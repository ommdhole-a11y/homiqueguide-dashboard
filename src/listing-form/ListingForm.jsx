// The property listing form, used unchanged by the user dashboard and the
// admin panel (the admin copy is synced from here: npm run sync:listing-form).
// Everything app-specific comes in through `adapter`:
//   meta(), get(id), create(body), update(id, body), saveMedia(id, items),
//   upload(file, use, listingId) -> { url, kind, viewUrl? }   use: 'listing' | 'document'
//     (listingId lets the server name photos after the listing, for SEO)
//   fileUrl(url), publicUrl(listing)
//   places(path) -> city, area and approval lookups (/public/india/places/…)
//   owner mode: submit(id)        admin mode: publish(id), unpublish(id)

import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, Dumbbell, ImagePlus, KeyRound, LayoutGrid, ListPlus, PenLine, Phone, Tag, FileText, Trash2, ChevronLeft, ChevronRight, Send, MapPin, ExternalLink, Star,
  LocateFixed, EyeOff, Globe, Sparkles, Building2, House, Castle, Layers, Rows3, Crown, BedSingle, LandPlot, Store, BriefcaseBusiness, ShoppingBag, Warehouse, Laptop, Wheat, Factory, ShieldCheck,
} from 'lucide-react';
import { Alert, Badge, Button, Checkbox, Chips, Field, Loading, More, Select, Spinner, TextArea, TextInput, cls, useAction } from './ui';
import { HelpLinks, Suggest } from './place';
import { enhancePhoto } from './enhance';
import {
  AMENITIES, AREA_UNITS, CONFIGURATIONS, KINDS, PROJECT_STATUS_LABELS, PURPOSE_LABELS, STATE, STATES, TYPE_LABELS,
  inr, priceText, thumbOf,
} from './options';

// First time: type and place, the few details that matter, photos, then submit.
// "Extras" holds everything optional (title, description, amenities, address, files).
export const STEPS = ['Property', 'Price & details', 'Photos', 'Extras', 'Submit'];
const REVIEW = 4;
// Where each field lives, so a save error opens the step that shows it.
const BASICS = ['purpose', 'transactionType', 'category', 'type', 'city', 'stateName', 'locality', 'pincode', 'builderName', 'organizationId'];
const MORE = ['description', 'amenities', 'ownership', 'otherRooms', 'superArea', 'balconies', 'propertyAge', 'facing', 'totalUnits', 'totalTowers', 'projectArea',
  'address', 'latitude', 'longitude', 'contactName', 'contactPhone', 'whatsappPhone', 'videoUrl'];
function stepOfField(k, { isProject, isRent }) {
  if (BASICS.includes(k)) return 0;
  if (k === 'title') return isProject ? 0 : 3;
  if (k === 'maintenance') return isRent ? 1 : 3;
  if (k === 'totalFloors') return isProject ? 3 : 1;
  return MORE.includes(k) ? 3 : 1;
}
const BHK_CHOICES = [{ value: '0', label: '1 RK' }, { value: '1', label: '1' }, { value: '2', label: '2' }, { value: '3', label: '3' }, { value: '4', label: '4' }, { value: '5', label: '5+' }];
const TENANT_CHOICES = [{ value: 'any', label: 'Anyone' }, { value: 'family', label: 'Only family' }, { value: 'boys', label: 'Only boys' }, { value: 'girls', label: 'Only girls' }, { value: 'bachelors', label: 'Bachelors (boys or girls)' }, { value: 'couples', label: 'Couples' }, { value: 'students', label: 'Students' }, { value: 'professionals', label: 'Working professionals' }, { value: 'company', label: 'Company lease' }];
const LEASE_CHOICES = [{ value: 'any', label: 'Anyone' }, { value: 'company', label: 'Company' }];
const KIND_ICON = { Apartment: Building2, 'Independent House': House, Villa: Castle, 'Builder Floor': Layers, 'Row House': Rows3, Penthouse: Crown, Studio: BedSingle, 'Residential Plot': LandPlot, Shop: Store, Office: BriefcaseBusiness, Showroom: ShoppingBag, Warehouse, 'Co-working': Laptop, 'Agricultural Land': Wheat, 'Commercial Plot': LandPlot, 'Industrial Plot': Factory };
const MAX_PHOTOS = 30;
const PURPOSE_ICON = { sale: Tag, rent: KeyRound, project: Building2 };
// Shown first; the rest sit behind "More".
const COMMON_KINDS = ['Apartment', 'Independent House', 'Residential Plot', 'Shop', 'Office', 'Villa', 'Builder Floor'];
const kindRank = (t) => (COMMON_KINDS.includes(t) ? COMMON_KINDS.indexOf(t) : COMMON_KINDS.length);
const OWNERSHIP_CHOICES = [
  { value: '', label: 'Choose…' }, { value: 'freehold', label: 'Freehold' }, { value: 'leasehold', label: 'Leasehold' },
  { value: 'cooperative', label: 'Co-operative society' }, { value: 'poa', label: 'Power of attorney' },
];
const OTHER_ROOMS = ['Pooja room', 'Study room', 'Servant room', 'Store room'];

const EMPTY = {
  purpose: 'sale', category: 'residential', type: 'Apartment', title: '', organizationId: '', builderName: '',
  city: '', stateName: '', approvals: [], locality: '', address: '', pincode: '', latitude: '', longitude: '',
  bhk: '', bathrooms: '', balconies: '', furnishing: '', floorNo: '', totalFloors: '', facing: '',
  carpetArea: '', areaMax: '', superArea: '', plotArea: '', areaUnit: 'sqft', possession: '', propertyAge: '',
  projectStatus: '', possessionDate: '', reraNumber: '', configurations: [], totalUnits: '', totalTowers: '', projectArea: '',
  price: '', priceMax: '', priceNegotiable: false, maintenance: '', deposit: '',
  amenities: [], description: '', videoUrl: '',
  contactName: '', contactPhone: '', whatsappPhone: '',
  availableFrom: '', preferredTenants: '',
  transactionType: '', ownership: '', coveredParking: '', openParking: '', otherRooms: [],
};
const NUMBERS = [
  'bhk', 'bathrooms', 'balconies', 'floorNo', 'totalFloors', 'carpetArea', 'areaMax', 'superArea', 'plotArea', 'price', 'priceMax',
  'maintenance', 'deposit', 'coveredParking', 'openParking', 'latitude', 'longitude', 'totalUnits', 'totalTowers', 'projectArea',
];

const fromListing = (p) => {
  const v = { ...EMPTY };
  for (const k of Object.keys(EMPTY)) if (p[k] !== undefined && p[k] !== null) v[k] = p[k];
  v.organizationId = p.organizationId || '';
  if (!p.price) v.price = ''; // drafts are stored with price 0
  return v;
};

const toPayload = (v) => {
  const out = { ...v, region: 'India' };
  for (const k of NUMBERS) out[k] = v[k] === '' || v[k] === null ? null : Number(v[k]);
  delete out.organizationId;
  return out;
};

const isPdf = (url) => /\.pdf($|\?)/i.test(url || '');

// Phones: a thin progress bar with the step name. Wider screens: named steps.
function Stepper({ step, setStep, canJump }) {
  return (
    <div className="mb-4 sm:mb-6">
      <p className="mb-2 flex items-baseline justify-between text-sm sm:hidden">
        <span className="font-bold text-heading">{STEPS[step]}</span>
        <span className="text-muted">{step + 1} of {STEPS.length}</span>
      </p>
      <ol className="flex gap-1.5 sm:gap-2">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1">
            <button type="button" disabled={!canJump} onClick={() => setStep(i)} aria-label={`Step ${i + 1}: ${s}`} aria-current={i === step ? 'step' : undefined} className="block w-full py-1.5 text-left sm:py-0">
              <span className={`block h-1.5 rounded-full transition ${i <= step ? 'bg-primary' : 'bg-slate-200'}`} />
              <span className={`mt-2 hidden text-sm font-semibold sm:block ${i === step ? 'text-primary' : i < step ? 'text-heading' : 'text-muted'}`}>{s}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

function NumberInput({ id, label, value, onChange, error, suffix, hint, ...props }) {
  return (
    <Field id={id} label={label} error={error} hint={hint}>
      <div className="relative">
        <TextInput id={id} type="number" inputMode="decimal" min="0" value={value} onChange={(e) => onChange(e.target.value)} error={error} className={suffix ? 'pr-16' : ''} {...props} />
        {suffix && <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-muted">{suffix}</span>}
      </div>
    </Field>
  );
}

// Area with its unit in the same box.
function AreaInput({ id, label, value, onChange, error, unit, setUnit }) {
  return (
    <Field id={id} label={label} error={error}>
      <div className="flex gap-2">
        <TextInput id={id} type="number" inputMode="decimal" min="0" value={value} onChange={(e) => onChange(e.target.value)} error={error} className="min-w-0 flex-1" />
        <Select id={`${id}-unit`} aria-label="Area unit" value={unit} onChange={setUnit} options={AREA_UNITS} className="!w-24 shrink-0 !px-2.5" />
      </div>
    </Field>
  );
}

// viewUrl opens a private file (papers, new PDFs) for a short time; url is what gets saved.
// Thumbnails show the whole photo (object-contain): nothing is ever cropped.
function MediaList({ items, onChange, disabled, fileUrl }) {
  const move = (i, d) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((m, i) => (
        <li key={m.url} className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
          {isPdf(m.url) ? (
            <a href={fileUrl(m.viewUrl || m.url)} target="_blank" rel="noreferrer" className="flex aspect-[4/3] flex-col items-center justify-center gap-1 text-sm text-body">
              <FileText className="h-8 w-8 text-primary" /> PDF
            </a>
          ) : (
            <a href={fileUrl(m.viewUrl || m.url)} target="_blank" rel="noreferrer" className="block bg-slate-100" title="Open full photo">
              <img src={fileUrl(thumbOf(m.viewUrl || m.url))} alt={m.caption || ''} loading="lazy" className="aspect-[4/3] w-full object-contain" />
            </a>
          )}
          {i === 0 && m.kind === 'image' && (
            <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-heading/80 px-2 py-0.5 text-[11px] font-semibold text-white"><Star className="h-3 w-3" /> Cover</span>
          )}
          {!disabled && (
            <div className="flex flex-wrap items-center justify-end gap-1 border-t border-slate-200 bg-white p-1.5">
              <input
                className="w-full min-w-0 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Room name"
                value={m.caption || ''}
                maxLength={120}
                onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)), true)}
                onBlur={() => onChange(items)}
                aria-label="Caption"
              />
              <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1 text-muted hover:bg-slate-100 disabled:opacity-30" aria-label="Move earlier"><ChevronLeft className="h-4 w-4" /></button>
              <button type="button" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="rounded p-1 text-muted hover:bg-slate-100 disabled:opacity-30" aria-label="Move later"><ChevronRight className="h-4 w-4" /></button>
              <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} className="rounded p-1 text-danger hover:bg-danger/5" aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

// Two ready descriptions from the saved details. The owner reads and edits.
function AiWriter({ write, onUse }) {
  const a = useAction();
  const [d, setD] = useState(null);
  return (
    <div className="rounded-2xl bg-primary-light/50 p-4 ring-1 ring-primary/10">
      <button type="button" className="btn-outline" disabled={a.busy} onClick={async () => { const r = await a.run(write); if (r) setD(r); }}>{a.busy ? <Spinner /> : <Sparkles className="h-4 w-4" />} Write it for me</button>
      <p className="mt-2 text-xs text-muted">Read it once before you use it.</p>
      {a.error && <p className="mt-2 text-[13px] text-danger">{a.error}</p>}
      {d && ['english', 'hinglish'].map((k) => (
        <div key={k} className="mt-3 rounded-xl bg-white p-3 text-sm">
          <p className="whitespace-pre-line">{d[k]}</p>
          <button type="button" className="mt-2 text-sm font-semibold text-primary" onClick={() => onUse(d[k])}>Use {k === 'english' ? 'English' : 'Hinglish'}</button>
        </div>
      ))}
    </div>
  );
}

// Uploads one file at a time (keeps the single-core server responsive) and
// reports progress. Every photo is converted to WebP on the server.
function Uploader({ enhance = false, label, accept, use, upload, onUploaded, disabled, hint, max = Infinity }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(0);
  const [errs, setErrs] = useState([]);
  const [improve, setImprove] = useState(true);
  const pick = async (files) => {
    setErrs([]);
    const list = [...files].slice(0, max);
    const skipped = files.length - list.length;
    setBusy(list.length);
    const done = [];
    const failed = skipped > 0 ? [`${skipped} file(s) skipped: the limit is ${MAX_PHOTOS} photos.`] : [];
    for (const f of list) {
      try {
        done.push(await upload(enhance && improve ? await enhancePhoto(f) : f, use));
      } catch (e) {
        failed.push(`${f.name}: ${e.message}`);
      }
      setBusy((b) => b - 1);
    }
    setErrs(failed);
    if (done.length) onUploaded(done);
    if (ref.current) ref.current.value = '';
  };
  return (
    <div>
      <label
        className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-slate-200 bg-white px-4 py-6 text-center text-sm transition hover:border-primary/50 hover:bg-primary-light/30 ${disabled ? 'pointer-events-none opacity-50' : ''}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files); }}
      >
        {busy ? <Spinner className="h-6 w-6 text-primary" /> : <ImagePlus className="h-6 w-6 text-primary" />}
        <span className="font-semibold text-heading">{busy ? `Uploading… ${busy} left` : label}</span>
        {hint && <span className="text-xs text-muted">{hint}</span>}
        <input ref={ref} type="file" accept={accept} multiple className="sr-only" onChange={(e) => pick(e.target.files)} disabled={disabled || busy > 0} />
      </label>
      {enhance && <label className="mt-2 flex items-center gap-2 text-[13px] text-body"><input type="checkbox" className="h-4 w-4 accent-[#6633EC]" checked={improve} onChange={(e) => setImprove(e.target.checked)} /> Brighten dark photos</label>}
      {errs.map((e) => <p key={e} className="mt-2 text-[13px] text-danger">{e}</p>)}
    </div>
  );
}

// Which bodies approved the layout or building. Only those that exist in the
// chosen city are offered. Buyers see them as badges on the listing.
function Approvals({ data, v, set, err, hideRera }) {
  if (!data) return null;
  return (
    <>
      <div>
        <p className="mb-2 text-[13px] text-muted">Pick only what you have papers for.</p>
        <Chips multiple options={data.options.map((o) => o.id)} labels={Object.fromEntries(data.options.map((o) => [o.id, o.id === 'na' ? 'NA order' : o.id === 'bank' ? 'Bank loan' : o.short]))} value={v.approvals} onChange={set('approvals')} />
        {v.approvals.length > 0 && <p className="mt-2 text-[13px] text-body">{v.approvals.map((a) => data.options.find((o) => o.id === a)?.name).filter(Boolean).join(' · ')}</p>}
      </div>
      {!hideRera && (
        <Field id="rera" label={`${data.rera} number`} error={err('reraNumber')}>
          <TextInput id="rera" value={v.reraNumber} maxLength={60} onChange={(e) => set('reraNumber')(e.target.value.toUpperCase())} />
        </Field>
      )}
    </>
  );
}

export default function ListingForm({ adapter, mode = 'owner', id, step: rawStep, setStep, onCreated, companies = [], defaultOrgId = '', defaultContact = null, onFinished }) {
  const isAdmin = mode === 'admin';
  const isNew = !id;
  const step = Math.min(Math.max(Number(rawStep) || 0, 0), STEPS.length - 1);
  const [meta, setMeta] = useState(null);
  const [listing, setListing] = useState(null);
  const [v, setV] = useState(EMPTY);
  const [media, setMedia] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const [missing, setMissing] = useState([]);
  const [allKinds, setAllKinds] = useState(false);
  const [editState, setEditState] = useState(false);
  const [inCity, setInCity] = useState(false);
  const [fixed, setFixed] = useState({}); // fields changed since the last save
  const save = useAction();
  const mediaSave = useAction();

  useEffect(() => {
    adapter.meta().then(setMeta).catch((e) => setLoadError(e.message));
  }, [adapter]);
  useEffect(() => {
    if (isNew) {
      setListing(null);
      setV({ ...EMPTY, organizationId: defaultOrgId });
      setMedia([]);
      return;
    }
    adapter
      .get(id)
      .then((p) => {
        setListing(p);
        setV(fromListing(p));
        setMedia([
          ...p.images.map((m) => ({ ...m, kind: 'image' })),
          ...p.floorPlans.map((m) => ({ ...m, kind: 'floor_plan' })),
          ...p.documents.map((m) => ({ ...m, kind: 'document' })),
        ]);
      })
      .catch((e) => setLoadError(e.message));
  }, [adapter, id, isNew, defaultOrgId]);

  const readOnly = Boolean(listing && !isAdmin && (!listing.canEdit || listing.state === 'in_review' || listing.state === 'sold'));
  // Changing a field clears its red mark; the next Continue checks it again.
  const edit = (patch) => { setFixed((f) => ({ ...f, ...patch })); setV((s) => ({ ...s, ...patch })); };
  const set = (k) => (val) => edit({ [k]: val });
  const types = meta?.types?.[v.category] || [];
  useEffect(() => {
    if (types.length && !types.includes(v.type)) setV((s) => ({ ...s, type: types[0] }));
  }, [v.category, types, v.type]);
  // Unit types belong to a category; drop ones that no longer apply.
  useEffect(() => {
    const allowed = CONFIGURATIONS[v.category] || [];
    if (v.configurations.some((c) => !allowed.includes(c))) setV((s) => ({ ...s, configurations: s.configurations.filter((c) => allowed.includes(c)) }));
  }, [v.category, v.configurations]);

  // Approving bodies depend on the city: NMRDA in Nagpur, PMRDA in Pune…
  const [approvals, setApprovals] = useState(null);
  useEffect(() => {
    if (!adapter.places || !v.city) { setApprovals(null); return undefined; }
    let alive = true;
    const t = setTimeout(() => adapter.places(`approvals?city=${encodeURIComponent(v.city)}&state=${encodeURIComponent(v.stateName || '')}`).then((r) => {
      if (!alive) return;
      setApprovals(r);
      // Another city: drop approvals that do not exist there.
      const ids = r.options.map((o) => o.id);
      setV((s) => ({ ...s, stateName: s.stateName || r.state, approvals: s.approvals.filter((a) => ids.includes(a)) }));
    }).catch(() => {}), 300);
    return () => { alive = false; clearTimeout(t); };
  }, [adapter, v.city, v.stateName]);
  const loadCities = adapter.places && ((q) => adapter.places(`cities?limit=8&q=${encodeURIComponent(q)}`).then((r) => r.map((c) => ({ key: c.slug, title: c.name, note: c.state, state: c.state }))));
  const loadAreas = adapter.places && ((q) => (q ? adapter.places(`areas?city=${encodeURIComponent(v.city)}&state=${encodeURIComponent(v.stateName || '')}&q=${encodeURIComponent(q)}`).then((r) => r.map((a) => ({ key: a.name + a.pincode, title: a.name, note: a.pincode, pincode: a.pincode }))) : Promise.resolve([])));

  const err = (k) => (k in fixed ? undefined : save.fields[k]);

  // What the server needs before review, asked on the step that shows it.
  // Staff may still save an unfinished draft.
  function unanswered() {
    if (isAdmin) return {};
    const project = v.purpose === 'project';
    const need = {};
    if (step === 0) {
      if (project && !v.title.trim()) need.title = 'Enter the project name.';
      if (!v.city.trim()) need.city = 'Choose the city.';
      if (!v.locality.trim()) need.locality = 'Enter the area.';
    }
    if (step === 1) {
      if (!(Number(v.price) > 0)) need.price = v.purpose === 'rent' ? 'Enter the rent.' : 'Enter the price.';
      if (project && !v.projectStatus) need.projectStatus = 'Choose the status.';
      if (project && v.category === 'residential' && !v.configurations.length) need.configurations = 'Pick at least one.';
      if (!project && v.category === 'residential' && (v.bhk === '' || v.bhk === null)) need.bhk = 'Pick the BHK.';
      if (!project && v.category === 'land' && !(Number(v.plotArea) > 0)) need.plotArea = 'Enter the plot area.';
      // An older listing may have only the super built-up area.
      if (!project && v.category !== 'land' && !(Number(v.carpetArea) > 0 || Number(v.superArea) > 0)) need.carpetArea = 'Enter the area.';
    }
    return need;
  }

  async function persist(nextStep) {
    setNotice('');
    setFixed({});
    const res = await save.run(async () => {
      const need = unanswered();
      if (Object.keys(need).length) throw Object.assign(new Error('Please fill the fields marked in red.'), { fields: need });
      if (isNew) {
        const created = await adapter.create({ ...toPayload(v), organizationId: v.organizationId || null });
        onCreated(created.id, nextStep);
        return created;
      }
      const r = await adapter.update(id, toPayload(v));
      setListing((l) => ({ ...l, ...r.data }));
      // The server may rename an untouched auto title ("2 BHK flat for rent in …").
      setV((s) => ({ ...s, title: r.data.title }));
      if (r.wentBackToDraft) setNotice('Your changes were saved. The listing is hidden until you submit it and it is approved again.');
      return r;
    });
    if (res && !isNew) setStep(nextStep);
  }
  // Each step starts at the top (the Continue button sits at the bottom).
  useEffect(() => { window.scrollTo(0, 0); }, [step]);
  // A field error on another step: open that step so it can be fixed, then
  // bring the first marked field into view.
  useEffect(() => {
    const keys = Object.keys(save.fields || {});
    if (!keys.length) return undefined;
    const steps = keys.map((k) => stepOfField(k, { isProject: v.purpose === 'project', isRent: v.purpose === 'rent' }));
    if (!steps.includes(step)) setStep(Math.min(...steps));
    const t = setTimeout(() => document.querySelector('[id$="-error"]')?.scrollIntoView({ block: 'center' }), 80);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [save.fields]);

  async function saveMedia(items) {
    setMedia(items);
    const r = await mediaSave.run(() => adapter.saveMedia(id, items.map(({ kind, url, caption }) => ({ kind, url, caption }))));
    if (r?.wentBackToDraft) setNotice('Photos updated. The listing is hidden until you submit it and it is approved again.');
    if (r) setListing((l) => ({ ...l, ...r.data }));
  }

  async function finish(action) {
    setMissing([]);
    const r = await save.run(async () => {
      try {
        return await adapter[action](id);
      } catch (e) {
        if (e.payload?.missing) setMissing(e.payload.missing);
        throw e;
      }
    });
    if (r) setListing((l) => ({ ...l, ...r }));
    if (r) onFinished?.(action, r);
  }

  const uploadFor = (file, use) => adapter.upload(file, use, id);
  const images = media.filter((m) => m.kind === 'image');
  const plans = media.filter((m) => m.kind === 'floor_plan');
  const docs = media.filter((m) => m.kind === 'document');
  const replaceKind = (kind, list, localOnly) => {
    const next = [...media.filter((m) => m.kind !== kind), ...list.map((m) => ({ ...m, kind }))];
    const ordered = ['image', 'floor_plan', 'document'].flatMap((k) => next.filter((m) => m.kind === k));
    if (localOnly) setMedia(ordered);
    else saveMedia(ordered);
  };

  if (loadError) return <Alert>{loadError}</Alert>;
  if (!meta || (!isNew && !listing)) return <Loading />;

  const isLand = v.category === 'land';
  const isRent = v.purpose === 'rent';
  // Company listings show the company name; personal ones the account name (as the server does).
  const defaultName = (v.organizationId && companies.find((c) => c.id === v.organizationId)?.name) || defaultContact?.name || '';
  const isProject = v.purpose === 'project';
  const tenants = v.category === 'commercial' ? LEASE_CHOICES : TENANT_CHOICES;
  const st = listing ? STATE[listing.state] : null;
  const unitLabel = AREA_UNITS.find((u) => u.value === v.areaUnit)?.label || v.areaUnit;
  const anyErr = (...keys) => keys.some((k) => err(k));
  // The state follows the city. Ask only when the city is not in our list.
  const askState = editState || Boolean(err('stateName')) || (!inCity && Boolean(v.city) && !v.stateName && Boolean(approvals));
  const kinds = KINDS.filter(([c, t]) => (!meta.types || meta.types[c]?.includes(t)) && (allKinds || COMMON_KINDS.includes(t) || v.type === t))
    .sort((a, b) => kindRank(a[1]) - kindRank(b[1]));

  return (
    <div className={isAdmin ? '' : 'mx-auto max-w-3xl'}>
      <div className="mb-4 flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-xl font-extrabold tracking-tight text-heading sm:text-2xl">{isNew ? 'Post a property' : listing.title}</h1>
          {st && <Badge tone={st.tone}>{st.label}</Badge>}
          {listing?.state === 'live' && (
            <a href={adapter.publicUrl(listing)} target="_blank" rel="noreferrer" className={`${cls.btn} ${cls.ghost}`}><ExternalLink className="h-4 w-4" /> View on website</a>
          )}
        </div>
        {!isAdmin && <HelpLinks />}
      </div>

      <div className="mb-4 space-y-3 empty:hidden">
        {!isAdmin && listing?.state === 'in_review' && <Alert tone="info">Our team is checking this listing, usually within one working day. You can edit it after that.</Alert>}
        {['changes_requested', 'rejected'].includes(listing?.state) && listing.moderationNote && <Alert tone="warning"><strong>Reviewer note:</strong> {listing.moderationNote}</Alert>}
        {!isAdmin && listing && !listing.canEdit && <Alert tone="info">Only the listing owner or a company manager can change this listing.</Alert>}
        {isAdmin && listing?.state === 'live' && <Alert tone="info">This listing is live. Changes you save appear on the website straight away.</Alert>}
        {notice && <Alert tone="success">{notice}</Alert>}
      </div>

      <Stepper step={step} setStep={setStep} canJump={!isNew} />

      <section className={`${cls.card} px-4 pt-4 sm:p-6 ${step === REVIEW ? 'pb-1' : ''}`}>
        <fieldset disabled={readOnly || save.busy} className="space-y-5">
          {step === 0 && (
            <>
              <Field label="I want to">
                <div className="grid grid-cols-3 gap-2">
                  {meta.purposes.map((p) => {
                    const Icon = PURPOSE_ICON[p] || Building2;
                    return (
                      <button type="button" key={p} onClick={() => set('purpose')(p)} aria-pressed={v.purpose === p}
                        className={`flex flex-col items-center gap-1.5 rounded-2xl px-1 py-3.5 text-center text-sm font-bold leading-tight transition ${v.purpose === p ? 'bg-primary text-white shadow-md shadow-primary/20' : 'bg-white text-heading ring-1 ring-slate-200 hover:ring-primary/40'}`}>
                        <Icon className="h-6 w-6" /> {PURPOSE_LABELS[p] || p}
                      </button>
                    );
                  })}
                </div>
              </Field>
              <Field label="Property type">
                <div className="grid grid-cols-4 gap-2">
                  {kinds.map(([c, t, label]) => {
                    const Icon = KIND_ICON[t] || Building2;
                    const on = v.type === t && v.category === c;
                    return (
                      <button type="button" key={t} aria-pressed={on} onClick={() => setV((s) => ({ ...s, category: c, type: t }))}
                        className={`flex flex-col items-center gap-1.5 rounded-2xl px-1 py-3 text-center text-xs font-semibold leading-tight transition sm:text-[13px] ${on ? 'bg-primary-light text-primary ring-2 ring-primary' : 'bg-white text-body ring-1 ring-slate-200 hover:ring-primary/40'}`}>
                        <Icon className="h-6 w-6" /> {label}
                      </button>
                    );
                  })}
                  {!allKinds && (
                    <button type="button" onClick={() => setAllKinds(true)} className="flex flex-col items-center gap-1.5 rounded-2xl bg-slate-50 px-1 py-3 text-center text-xs font-semibold leading-tight text-primary ring-1 ring-slate-200 hover:ring-primary/40 sm:text-[13px]">
                      <LayoutGrid className="h-6 w-6" /> More
                    </button>
                  )}
                </div>
              </Field>
              {v.purpose === 'sale' && (
                <Field label="New or resale?">
                  <Chips options={['new', 'resale']} labels={{ new: 'New booking', resale: 'Resale' }} value={v.transactionType} onChange={set('transactionType')} />
                </Field>
              )}
              {isProject && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="title" label="Project name" error={err('title')}>
                    <TextInput id="title" value={v.title} maxLength={150} onChange={(e) => set('title')(e.target.value)} error={err('title')} placeholder="e.g. Skyline Heights" />
                  </Field>
                  {(isAdmin || !v.organizationId) && (
                    <Field id="builder" label="Builder name" error={err('builderName')}>
                      <TextInput id="builder" value={v.builderName} maxLength={120} onChange={(e) => set('builderName')(e.target.value)} />
                    </Field>
                  )}
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div onFocus={() => setInCity(true)} onBlur={() => setInCity(false)}>
                  <Field id="city" label="City" error={err('city')} hint={v.stateName && !askState ? <>{v.stateName} · <button type="button" className="font-semibold text-primary" onClick={() => setEditState(true)}>Change</button></> : undefined}>
                    <Suggest id="city" value={v.city} load={loadCities} error={err('city')} placeholder="e.g. Nagpur" onChange={(x) => edit({ city: x, stateName: '' })} onPick={(o) => edit({ city: o.title, stateName: o.state })} />
                  </Field>
                </div>
                {askState && (
                  <Field id="stateName" label="State" error={err('stateName')}>
                    <Select id="stateName" value={v.stateName} onChange={set('stateName')} options={[{ value: '', label: 'Choose…' }, ...STATES]} />
                  </Field>
                )}
                <Field id="locality" label="Area" error={err('locality')}>
                  <Suggest id="locality" value={v.locality} load={loadAreas} error={err('locality')} placeholder="Area name or PIN code" onChange={set('locality')} onPick={(o) => edit({ locality: o.title, ...(o.pincode ? { pincode: o.pincode } : {}) })} />
                </Field>
                <Field id="pincode" label="PIN code" error={err('pincode')}><TextInput id="pincode" value={v.pincode} onChange={(e) => set('pincode')(e.target.value)} error={err('pincode')} inputMode="numeric" maxLength={6} placeholder="Optional" /></Field>
              </div>
              {!isAdmin && isNew && companies.length > 0 && (
                <Field id="org" label="List under" hint="Your company managers can see company listings and leads.">
                  <Select id="org" value={v.organizationId} onChange={set('organizationId')} options={[{ value: '', label: 'Myself' }, ...companies.map((c) => ({ value: c.id, label: c.name }))]} />
                </Field>
              )}
            </>
          )}

          {step === 1 && isProject && (
            <>
              <Field id="config" label="Unit types" error={err('configurations')}>
                <Chips multiple options={CONFIGURATIONS[v.category] || []} value={v.configurations} onChange={set('configurations')} />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <NumberInput id="price" label="Price from (₹)" value={v.price} onChange={set('price')} error={err('price')} hint={inr(v.price)} />
                <NumberInput id="pmax" label="Price up to (₹)" value={v.priceMax} onChange={set('priceMax')} error={err('priceMax')} hint={inr(v.priceMax)} placeholder="Optional" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="pstatus" label="Project status" error={err('projectStatus')}>
                  <Select id="pstatus" value={v.projectStatus} onChange={set('projectStatus')} error={err('projectStatus')} options={[{ value: '', label: 'Choose…' }, ...Object.entries(PROJECT_STATUS_LABELS).map(([value, label]) => ({ value, label }))]} />
                </Field>
                <Field id="pdate" label="Possession month" error={err('possessionDate')}>
                  <TextInput id="pdate" type="month" value={v.possessionDate} onChange={(e) => set('possessionDate')(e.target.value)} error={err('possessionDate')} min="2000-01" max="2099-12" />
                </Field>
                <AreaInput id="amin" label="Smallest unit (carpet)" value={v.carpetArea} onChange={set('carpetArea')} error={err('carpetArea')} unit={v.areaUnit} setUnit={set('areaUnit')} />
                <NumberInput id="amax" label="Largest unit (carpet)" value={v.areaMax} onChange={set('areaMax')} error={err('areaMax')} suffix={unitLabel} />
              </div>
              <Field id="rera" label={`${approvals?.rera || 'RERA'} number`} error={err('reraNumber')}>
                <TextInput id="rera" value={v.reraNumber} maxLength={60} onChange={(e) => set('reraNumber')(e.target.value.toUpperCase())} />
              </Field>
              {approvals && (
                <More title="Approvals" Icon={ShieldCheck} optional note={v.approvals.length ? `${v.approvals.length} selected` : ''}>
                  <Approvals data={approvals} v={v} set={set} err={err} hideRera />
                </More>
              )}
            </>
          )}

          {step === 1 && !isProject && (
            <>
              {v.category === 'residential' && (
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field id="bhk" label="BHK" error={err('bhk')}>
                    <Chips options={BHK_CHOICES.map((b) => b.value)} labels={Object.fromEntries(BHK_CHOICES.map((b) => [b.value, b.label]))} value={v.bhk === '' || v.bhk === null ? '' : String(v.bhk)} onChange={set('bhk')} />
                  </Field>
                  <Field id="baths" label="Bathrooms" error={err('bathrooms')}>
                    <Chips options={['1', '2', '3', '4', '5']} labels={{ 5: '5+' }} value={v.bathrooms === '' || v.bathrooms === null ? '' : String(v.bathrooms)} onChange={set('bathrooms')} />
                  </Field>
                </div>
              )}
              <div className="grid gap-5 sm:grid-cols-2">
                {isLand ? (
                  <AreaInput id="plot" label="Plot area" value={v.plotArea} onChange={set('plotArea')} error={err('plotArea')} unit={v.areaUnit} setUnit={set('areaUnit')} />
                ) : (
                  <AreaInput id="carpet" label="Carpet area" value={v.carpetArea} onChange={set('carpetArea')} error={err('carpetArea')} unit={v.areaUnit} setUnit={set('areaUnit')} />
                )}
                <NumberInput id="price" label={isRent ? 'Monthly rent (₹)' : 'Price (₹)'} value={v.price} onChange={set('price')} error={err('price')} hint={v.price ? `${inr(v.price)}${isRent ? ' / month' : ''}` : undefined} placeholder={isRent ? 'e.g. 15000' : 'e.g. 4500000'} />
              </div>
              <Checkbox id="neg" checked={Boolean(v.priceNegotiable)} onChange={set('priceNegotiable')}>{isRent ? 'Rent is negotiable' : 'Price is negotiable'}</Checkbox>

              {isRent && (
                <div className="grid grid-cols-2 gap-4">
                  <NumberInput id="dep" label="Deposit (₹)" value={v.deposit} onChange={set('deposit')} error={err('deposit')} hint={v.deposit && v.price ? `${+(v.deposit / v.price).toFixed(1)} months' rent` : undefined} />
                  <Field id="avail" label="Available from" error={err('availableFrom')}>
                    <TextInput id="avail" type="date" className="px-3" value={v.availableFrom} onChange={(e) => set('availableFrom')(e.target.value)} error={err('availableFrom')} min="2020-01-01" max="2099-12-31" />
                  </Field>
                </div>
              )}
              {isRent && !isLand && (
                <Field id="tenants" label={v.category === 'commercial' ? 'Lease to' : 'Who can rent it?'}>
                  <Select id="tenants" value={v.preferredTenants} onChange={set('preferredTenants')} options={[{ value: '', label: 'Choose…' }, ...tenants]} />
                </Field>
              )}

              {!isLand && (
                <>
                  <Field label="Furnishing">
                    <Chips options={['unfurnished', 'semi', 'full']} labels={{ unfurnished: 'None', semi: 'Semi', full: 'Full' }} value={v.furnishing} onChange={set('furnishing')} />
                  </Field>
                  {!isRent && (
                    <Field label="Possession">
                      <Chips options={['ready', 'under_construction']} labels={{ ready: 'Ready to move', under_construction: 'Under construction' }} value={v.possession} onChange={set('possession')} />
                    </Field>
                  )}
                  {!isRent && v.possession === 'under_construction' && (
                    <Field id="psdate" label="Possession month" error={err('possessionDate')}>
                      <TextInput id="psdate" type="month" value={v.possessionDate} onChange={(e) => set('possessionDate')(e.target.value)} error={err('possessionDate')} min="2000-01" max="2099-12" />
                    </Field>
                  )}
                  <More title={isRent ? 'Floor, parking, maintenance' : 'Floor and parking'} Icon={Layers} optional hasError={anyErr('floorNo', 'totalFloors', 'coveredParking', 'openParking', ...(isRent ? ['maintenance'] : []))}>
                    <div className="grid grid-cols-2 gap-4">
                      <NumberInput id="floor" label="Floor" value={v.floorNo} onChange={set('floorNo')} error={err('floorNo')} min="-3" placeholder="0 = ground" />
                      <NumberInput id="floors" label="Total floors" value={v.totalFloors} onChange={set('totalFloors')} error={err('totalFloors')} />
                      <NumberInput id="cpark" label="Covered parking" value={v.coveredParking} onChange={set('coveredParking')} error={err('coveredParking')} max="50" />
                      <NumberInput id="opark" label="Open parking" value={v.openParking} onChange={set('openParking')} error={err('openParking')} max="50" />
                      {isRent && <NumberInput id="maint" label="Maintenance (₹)" value={v.maintenance} onChange={set('maintenance')} error={err('maintenance')} placeholder="Per month" />}
                    </div>
                  </More>
                </>
              )}

              {!isRent && approvals && (
                <More title="Approvals and RERA" Icon={ShieldCheck} optional note={v.approvals.length ? `${v.approvals.length} selected` : v.reraNumber ? 'Added' : ''} hasError={anyErr('reraNumber')}>
                  <Approvals data={approvals} v={v} set={set} err={err} />
                </More>
              )}
            </>
          )}

          {step === 2 && !isNew && (
            <>
              {mediaSave.error && <Alert>{mediaSave.error}</Alert>}
              <div>
                <h3 className="mb-3 font-semibold text-heading">Photos <span className="font-normal text-muted">({images.length}/{MAX_PHOTOS})</span></h3>
                {images.length > 0 && <div className="mb-3"><MediaList items={images} fileUrl={adapter.fileUrl} onChange={(list, local) => replaceKind('image', list, local)} disabled={readOnly} /></div>}
                <Uploader
                  enhance
                  label="Add photos"
                  hint="5 or more bright photos get more calls"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  use="listing"
                  upload={uploadFor}
                  max={MAX_PHOTOS - images.length}
                  disabled={readOnly || images.length >= MAX_PHOTOS}
                  onUploaded={(files) => replaceKind('image', [...images, ...files.filter((f) => f.kind === 'image').map((f) => ({ url: f.url, caption: '' }))])}
                />
              </div>
            </>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <p className="text-sm text-muted">All optional. Open only what you want to add.</p>

              <More title={isProject ? 'Description' : 'Title and description'} Icon={PenLine} startOpen note={v.description ? 'Added' : ''} hasError={anyErr('title', 'description')}>
                {!isProject && (
                  <Field id="title" label="Title" error={err('title')}>
                    <TextInput id="title" value={v.title} maxLength={150} onChange={(e) => set('title')(e.target.value)} error={err('title')} />
                  </Field>
                )}
                <Field id="desc" label="Description" error={err('description')}>
                  <TextArea id="desc" value={v.description} onChange={(e) => set('description')(e.target.value)} className="min-h-[120px]" maxLength={5000} placeholder="Leave empty and we write it for you" />
                </Field>
                {adapter.describe && !isNew && !readOnly && <AiWriter write={async () => { if (listing?.state === 'draft') await adapter.update(id, toPayload(v)); return adapter.describe(id); }} onUse={set('description')} />}
              </More>

              <More title="Amenities" Icon={Dumbbell} note={v.amenities.length ? `${v.amenities.length} selected` : ''}>
                <Chips multiple options={AMENITIES} value={v.amenities} onChange={set('amenities')} />
              </More>

              <More title={isProject ? 'Project size' : 'More details'} Icon={ListPlus} hasError={anyErr('superArea', 'balconies', 'maintenance', 'totalUnits', 'totalTowers', 'totalFloors', 'projectArea')}>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {!isProject && !isLand && <NumberInput id="super" label="Super built-up" value={v.superArea} onChange={set('superArea')} error={err('superArea')} suffix={unitLabel} />}
                  {!isProject && v.category === 'residential' && <NumberInput id="balc" label="Balconies" value={v.balconies} onChange={set('balconies')} error={err('balconies')} max="20" />}
                  {!isProject && !isLand && !isRent && (
                    <Field id="age" label="Property age">
                      <Select id="age" value={v.propertyAge} onChange={set('propertyAge')} options={[{ value: '', label: 'Choose…' }, { value: 'new', label: 'New' }, { value: '0-1', label: 'Under 1 year' }, { value: '1-5', label: '1–5 years' }, { value: '5-10', label: '5–10 years' }, { value: '10+', label: '10+ years' }]} />
                    </Field>
                  )}
                  {!isProject && (
                    <Field id="facing" label="Facing">
                      <Select id="facing" value={v.facing} onChange={set('facing')} options={meta.facing.map((f) => ({ value: f, label: f ? f.replace(/(^|-)\w/g, (c) => c.toUpperCase()) : 'Choose…' }))} />
                    </Field>
                  )}
                  {!isProject && !isRent && <NumberInput id="maint" label="Maintenance" value={v.maintenance} onChange={set('maintenance')} error={err('maintenance')} placeholder="₹ per month" />}
                  {v.purpose === 'sale' && (
                    <Field id="own" label="Ownership">
                      <Select id="own" value={v.ownership} onChange={set('ownership')} options={OWNERSHIP_CHOICES} />
                    </Field>
                  )}
                  {isProject && (
                    <>
                      <NumberInput id="units" label="Total units" value={v.totalUnits} onChange={set('totalUnits')} error={err('totalUnits')} />
                      <NumberInput id="towers" label="Towers" value={v.totalTowers} onChange={set('totalTowers')} error={err('totalTowers')} />
                      <NumberInput id="floors" label="Floors per tower" value={v.totalFloors} onChange={set('totalFloors')} error={err('totalFloors')} />
                      <NumberInput id="parea" label="Project land" value={v.projectArea} onChange={set('projectArea')} error={err('projectArea')} suffix="acres" step="any" />
                    </>
                  )}
                </div>
                {!isProject && v.category === 'residential' && (
                  <Field label="Other rooms">
                    <Chips multiple options={OTHER_ROOMS} value={v.otherRooms} onChange={set('otherRooms')} />
                  </Field>
                )}
              </More>

              <More title="Address and map pin" Icon={MapPin} note={v.latitude && v.longitude ? 'Pin added' : v.address ? 'Added' : ''} hasError={anyErr('address', 'latitude', 'longitude')}>
                <Field id="address" label={isProject ? 'Site address' : 'Full address'} hint="Private. Not shown on the website.">
                  <TextArea id="address" value={v.address} onChange={(e) => set('address')(e.target.value)} className="min-h-[72px]" maxLength={300} />
                </Field>
                <div>
                  <Button
                    className="w-full sm:w-auto"
                    onClick={() =>
                      navigator.geolocation?.getCurrentPosition(
                        (pos) => setV((s) => ({ ...s, latitude: pos.coords.latitude.toFixed(6), longitude: pos.coords.longitude.toFixed(6) })),
                        () => save.setError('Location permission was denied. You can type the coordinates instead.')
                      )
                    }
                  >
                    <LocateFixed className="h-4 w-4" /> Use my current location
                  </Button>
                  <p className="mt-1.5 text-[13px] text-muted">Tap only when you are at the property.</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <NumberInput id="lat" label="Latitude" value={v.latitude} onChange={set('latitude')} error={err('latitude')} step="any" min="-90" />
                  <NumberInput id="lng" label="Longitude" value={v.longitude} onChange={set('longitude')} error={err('longitude')} step="any" min="-180" />
                </div>
                {v.latitude && v.longitude && (
                  <a className="inline-flex items-center gap-1 text-sm font-medium text-primary" href={`https://www.openstreetmap.org/?mlat=${v.latitude}&mlon=${v.longitude}#map=17/${v.latitude}/${v.longitude}`} target="_blank" rel="noreferrer">
                    <MapPin className="h-4 w-4" /> Check on map
                  </a>
                )}
              </More>

              {/* Buyers reach this number from the Call and WhatsApp buttons. It is
                  never printed on the page: they get it after leaving their own details. */}
              <More title="Contact number" Icon={Phone} note={v.contactPhone || defaultContact?.phone || ''} hasError={anyErr('contactName', 'contactPhone', 'whatsappPhone')}>
                <p className="text-[13px] text-muted">
                  {isAdmin ? "Leave empty to use the lister's or HomiqueGuide's number." : 'Leave empty to use your account number.'} People see it only after sharing their own details.
                </p>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field id="cname" label="Name" error={err('contactName')}>
                    <TextInput id="cname" value={v.contactName} maxLength={80} onChange={(e) => set('contactName')(e.target.value)} placeholder={isAdmin ? 'e.g. HomiqueGuide Sales' : defaultName || 'Your name'} error={err('contactName')} />
                  </Field>
                  <Field id="cphone" label="Mobile" error={err('contactPhone')}>
                    <TextInput id="cphone" type="tel" inputMode="tel" autoComplete="tel" value={v.contactPhone} maxLength={20} onChange={(e) => set('contactPhone')(e.target.value)} placeholder={defaultContact?.phone || '98765 43210'} error={err('contactPhone')} />
                  </Field>
                  <Field id="wphone" label="WhatsApp" error={err('whatsappPhone')}>
                    <TextInput id="wphone" type="tel" inputMode="tel" value={v.whatsappPhone} maxLength={20} onChange={(e) => set('whatsappPhone')(e.target.value)} placeholder="Same as mobile" error={err('whatsappPhone')} />
                  </Field>
                </div>
              </More>

              <More title="Floor plan, documents, video" Icon={FileText} note={plans.length + docs.length ? `${plans.length + docs.length} added` : v.videoUrl ? 'Added' : ''} hasError={Boolean(mediaSave.error) || anyErr('videoUrl')}>
                {!isNew && (
                  <>
                    {mediaSave.error && <Alert>{mediaSave.error}</Alert>}
                    <div>
                      {plans.length > 0 && <div className="mb-3"><MediaList items={plans} fileUrl={adapter.fileUrl} onChange={(list, local) => replaceKind('floor_plan', list, local)} disabled={readOnly} /></div>}
                      <Uploader label="Add floor plan" hint="Photo or PDF" accept="image/*,application/pdf" use="listing" upload={uploadFor} disabled={readOnly}
                        onUploaded={(files) => replaceKind('floor_plan', [...plans, ...files.map((f) => ({ url: f.url, viewUrl: f.viewUrl, caption: '' }))])} />
                    </div>
                    <div>
                      {docs.length > 0 && <div className="mb-3"><MediaList items={docs} fileUrl={adapter.fileUrl} onChange={(list, local) => replaceKind('document', list, local)} disabled={readOnly} /></div>}
                      <Uploader label="Add document" hint="Private. Only you and our team see it." accept="application/pdf,image/*" use="document" upload={uploadFor} disabled={readOnly}
                        onUploaded={(files) => replaceKind('document', [...docs, ...files.map((f) => ({ url: f.url, viewUrl: f.viewUrl, caption: '' }))])} />
                    </div>
                  </>
                )}
                <Field id="video" label="Video link" error={err('videoUrl')}>
                  <TextInput id="video" value={v.videoUrl} onChange={(e) => set('videoUrl')(e.target.value)} placeholder="YouTube or Vimeo link" error={err('videoUrl')} />
                </Field>
              </More>
            </div>
          )}

          {step === 4 && listing && (
            <div className="space-y-5">
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="h-40 w-full shrink-0 overflow-hidden rounded-2xl bg-slate-100 sm:w-60">
                  {listing.coverUrl && <img src={adapter.fileUrl(thumbOf(listing.coverUrl))} alt="" className="h-full w-full object-contain" />}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">{PURPOSE_LABELS[listing.purpose]} · {TYPE_LABELS[listing.type] || listing.type}</p>
                  <p className="mt-1 text-sm text-muted">{[listing.locality, listing.city].filter(Boolean).join(', ')}</p>
                  <p className="mt-2 text-lg font-extrabold text-primary">{priceText(listing)}</p>
                  <p className="mt-1 text-sm text-body">
                    {(listing.purpose === 'project'
                      ? [listing.configurations?.join(', '), listing.projectStatus && PROJECT_STATUS_LABELS[listing.projectStatus], listing.reraNumber && `RERA ${listing.reraNumber}`]
                      : [listing.bhk != null && `${listing.bhk} BHK`, listing.carpetArea && `${listing.carpetArea} ${listing.areaUnit} carpet`, listing.plotArea && `${listing.plotArea} ${listing.areaUnit} plot`]
                    )
                      .concat(`${listing.images.length} photo${listing.images.length === 1 ? '' : 's'}`)
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              </div>
              {missing.length > 0 && (
                <Alert>
                  Before {isAdmin ? 'publishing' : 'you submit'}, add: <ul className="mt-1 list-disc pl-5">{missing.map((m) => <li key={m}>{m}</li>)}</ul>
                </Alert>
              )}
              {isAdmin ? (
                <div className="flex flex-wrap gap-2 rounded-2xl bg-primary-light/60 p-4">
                  {listing.state !== 'live' ? (
                    <Button variant="primary" onClick={() => finish('publish')} disabled={save.busy}>{save.busy ? <Spinner /> : <Globe className="h-4 w-4" />} Publish on website</Button>
                  ) : (
                    <Button onClick={() => finish('unpublish')} disabled={save.busy}><EyeOff className="h-4 w-4" /> Hide from website</Button>
                  )}
                </div>
              ) : ['draft', 'changes_requested', 'rejected'].includes(listing.state) && listing.canEdit ? (
                <div className="rounded-2xl bg-primary-light/60 p-4">
                  <Button variant="primary" className="w-full sm:w-auto" onClick={() => finish('submit')} disabled={save.busy}>{save.busy ? <Spinner /> : <Send className="h-4 w-4" />} Submit for review</Button>
                  <p className="mt-2 text-[13px] text-primary-deep">Our team checks it before it goes live.</p>
                </div>
              ) : null}
              {listing.history?.length > 0 && (
                <More title="History">
                  <ul className="space-y-3 text-sm">
                    {listing.history.map((h, i) => (
                      <li key={i}>
                        <span className="font-semibold capitalize text-heading">{h.action.replace('_', ' ')}</span>
                        <span className="ml-2 text-[13px] text-muted">{new Date(`${h.created_at.replace(' ', 'T')}Z`).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                        {h.note && <span className="block text-body">{h.note}</span>}
                      </li>
                    ))}
                  </ul>
                </More>
              )}
            </div>
          )}
        </fieldset>

        {save.error && <div className="mt-5"><Alert>{save.error}</Alert></div>}

        <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex items-center gap-2 rounded-b-2xl border-t border-slate-100 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:static sm:mx-0 sm:justify-between sm:px-0 sm:pb-0 sm:pt-5">
          {step > 0 && <Button className="shrink-0 px-4 sm:px-5" aria-label="Back" onClick={() => setStep(step - 1)}><ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Back</span></Button>}
          {step < REVIEW && (
            <div className="flex flex-1 items-center justify-end gap-2">
              {readOnly ? (
                <Button className="flex-1 sm:flex-none" onClick={() => setStep(step + 1)}>Next <ArrowRight className="h-4 w-4" /></Button>
              ) : step === 2 ? (
                <>
                  <Button className="px-3 sm:px-5" onClick={() => persist(3)} disabled={save.busy || mediaSave.busy}><span className="sm:hidden">Extras</span><span className="hidden sm:inline">Add extras</span></Button>
                  <Button variant="primary" className="flex-1 px-3 sm:flex-none sm:px-5" onClick={() => persist(REVIEW)} disabled={save.busy || mediaSave.busy || images.length === 0}>
                    {save.busy || mediaSave.busy ? <Spinner /> : null} {images.length ? <>Continue <ArrowRight className="h-4 w-4" /></> : 'Add a photo first'}
                  </Button>
                </>
              ) : (
                <Button variant="primary" className="flex-1 sm:flex-none" onClick={() => persist(step === 3 ? REVIEW : step + 1)} disabled={save.busy}>
                  {save.busy ? <Spinner /> : null} Continue <ArrowRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
