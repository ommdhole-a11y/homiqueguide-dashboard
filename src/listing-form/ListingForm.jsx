// The property listing form, used unchanged by the user dashboard and the
// admin panel (the admin copy is synced from here: npm run sync:listing-form).
// Everything app-specific comes in through `adapter`:
//   meta(), get(id), create(body), update(id, body), saveMedia(id, items),
//   upload(file, use, listingId) -> { url, kind }   use: 'listing' | 'document'
//     (listingId lets the server name photos after the listing, for SEO)
//   fileUrl(url), publicUrl(listing)
//   places(path) -> city, area and approval lookups (/public/india/places/…)
//   owner mode: submit(id)        admin mode: publish(id), unpublish(id)

import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, Check, ImagePlus, FileText, Trash2, ChevronLeft, ChevronRight, Send, MapPin, ExternalLink, Info, Star,
  LocateFixed, EyeOff, Globe, Sparkles, Building2, House, Castle, Layers, Rows3, Crown, BedSingle, LandPlot, Store, BriefcaseBusiness, ShoppingBag, Warehouse, Laptop, Wheat, Factory, ShieldCheck,
} from 'lucide-react';
import { Alert, Badge, Button, Checkbox, Chips, Field, Loading, Select, Spinner, TextArea, TextInput, cls, useAction } from './ui';
import { HelpPanel, Suggest } from './place';
import { enhancePhoto } from './enhance';
import {
  AMENITIES, AREA_UNITS, CONFIGURATIONS, KINDS, PROJECT_STATUS_LABELS, PURPOSE_HINTS, PURPOSE_LABELS, STATE, STATES, TYPE_LABELS,
  inr, priceText, thumbOf,
} from './options';

// First time: type and place, the few details that matter, photos, then submit.
// "More" holds everything optional (title, description, amenities, address, files).
export const STEPS = ['Basics', 'Details & price', 'Photos', 'More (optional)', 'Review'];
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
// Indian buyers ask this first: a fresh booking from the builder, or resale.
const TRANSACTION_CHOICES = [
  ['new', 'New booking', 'First sale, from builder or first owner'],
  ['resale', 'Resale', 'Owned before, now being sold again'],
];
const OWNERSHIP_CHOICES = [
  { value: '', label: 'Not specified' }, { value: 'freehold', label: 'Freehold' }, { value: 'leasehold', label: 'Leasehold' },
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

function Stepper({ step, setStep, canJump }) {
  return (
    <ol className="mb-6 flex gap-1.5 overflow-x-auto pb-1">
      {STEPS.map((s, i) => (
        <li key={s} className="flex-1">
          <button
            type="button"
            disabled={!canJump}
            onClick={() => setStep(i)}
            className={`w-full min-w-[84px] rounded-xl px-2 py-2 text-left text-xs font-semibold transition ${
              i === step ? 'bg-primary text-white' : i < step ? 'bg-primary-light text-primary-deep' : 'bg-white text-muted ring-1 ring-slate-200'
            }`}
            aria-current={i === step ? 'step' : undefined}
          >
            <span className="block text-[10px] opacity-70">Step {i + 1}</span>
            {s}
          </button>
        </li>
      ))}
    </ol>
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
            <a href={fileUrl(m.url)} target="_blank" rel="noreferrer" className="flex aspect-[4/3] flex-col items-center justify-center gap-1 text-sm text-body">
              <FileText className="h-8 w-8 text-primary" /> PDF
            </a>
          ) : (
            <a href={fileUrl(m.url)} target="_blank" rel="noreferrer" className="block bg-slate-100" title="Open full photo">
              <img src={fileUrl(thumbOf(m.url))} alt={m.caption || ''} loading="lazy" className="aspect-[4/3] w-full object-contain" />
            </a>
          )}
          {i === 0 && m.kind === 'image' && (
            <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-heading/80 px-2 py-0.5 text-[11px] font-semibold text-white"><Star className="h-3 w-3" /> Cover</span>
          )}
          {!disabled && (
            <div className="flex items-center justify-between gap-1 border-t border-slate-200 bg-white p-1.5">
              <input
                className="min-w-0 flex-1 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Caption (e.g. Living room)"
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
      <p className="mt-2 text-xs text-muted">Uses only the details you filled. Read it once before you use it.</p>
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
      {enhance && <label className="mt-2 flex items-center gap-2 text-[13px] text-body"><input type="checkbox" className="h-4 w-4 accent-[#6633EC]" checked={improve} onChange={(e) => setImprove(e.target.checked)} /> Fix dark photos and make files smaller. Only the light changes.</label>}
      {errs.map((e) => <p key={e} className="mt-2 text-[13px] text-danger">{e}</p>)}
    </div>
  );
}

// Which bodies approved the layout or building. Only those that exist in the
// chosen city are offered. Buyers see them as badges on the listing.
function Approvals({ data, v, set, err, hideRera }) {
  if (!data) return null;
  return (
    <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
      <div>
        <p className="flex items-center gap-2 font-semibold text-heading"><ShieldCheck className="h-5 w-5 text-success" /> Approvals{data.city ? ` in ${data.city}` : ''}</p>
        <p className="mt-0.5 text-[13px] text-muted">Pick only what you have papers for. Each one shows as a badge on your listing.</p>
      </div>
      <Chips multiple options={data.options.map((o) => o.id)} labels={Object.fromEntries(data.options.map((o) => [o.id, o.id === 'na' ? 'NA order' : o.id === 'bank' ? 'Bank loan available' : `${o.short} approved`]))} value={v.approvals} onChange={set('approvals')} />
      {v.approvals.length > 0 && <p className="text-[13px] text-body">{v.approvals.map((a) => data.options.find((o) => o.id === a)?.name).filter(Boolean).join(' · ')}</p>}
      {!hideRera && (
        <Field id="rera" label={`${data.rera} number (optional)`} error={err('reraNumber')} hint="For a flat or plot in a registered project.">
          <TextInput id="rera" value={v.reraNumber} maxLength={60} onChange={(e) => set('reraNumber')(e.target.value.toUpperCase())} />
        </Field>
      )}
    </div>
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
  const set = (k) => (val) => setV((s) => ({ ...s, [k]: val }));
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

  const err = (k) => save.fields[k];

  async function persist(nextStep) {
    setNotice('');
    const res = await save.run(async () => {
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
  // A field error on another step: open that step so it can be fixed.
  useEffect(() => {
    const keys = Object.keys(save.fields || {});
    if (!keys.length) return;
    const steps = keys.map((k) => stepOfField(k, { isProject: v.purpose === 'project', isRent: v.purpose === 'rent' }));
    if (!steps.includes(step)) setStep(Math.min(...steps));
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
  const titleHint = isProject
    ? 'Example: Skyline Heights – 2 & 3 BHK new launch in Wakad, Pune'
    : isRent
      ? 'Example: Furnished 2 BHK flat for rent in Baner, Pune'
      : 'Example: 3 BHK flat with park view in Baner, Pune';

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-heading">{isNew ? 'Post a property' : listing.title}</h1>
        {st && <Badge tone={st.tone}>{st.label}</Badge>}
        {listing?.state === 'live' && (
          <a href={adapter.publicUrl(listing)} target="_blank" rel="noreferrer" className={`${cls.btn} ${cls.ghost}`}><ExternalLink className="h-4 w-4" /> View on website</a>
        )}
      </div>

      <div className="mb-5 space-y-3">
        {!isAdmin && listing?.state === 'in_review' && <Alert tone="info">Our team is reviewing this listing. You can edit it again once the review is done (usually within one working day).</Alert>}
        {['changes_requested', 'rejected'].includes(listing?.state) && listing.moderationNote && <Alert tone="warning"><strong>Reviewer note:</strong> {listing.moderationNote}</Alert>}
        {!isAdmin && listing && !listing.canEdit && <Alert tone="info">Only the listing owner or a company manager can change this listing.</Alert>}
        {isAdmin && listing?.state === 'live' && <Alert tone="info">This listing is live. Changes you save appear on the website straight away.</Alert>}
        {notice && <Alert tone="success">{notice}</Alert>}
      </div>

      <div className={isAdmin ? '' : 'grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]'}>
      {!isAdmin && <div className="order-last lg:order-first"><HelpPanel step={step} /></div>}
      <div className="min-w-0">
      <Stepper step={step} setStep={setStep} canJump={!isNew} />

      <section className={`${cls.card} p-5`}>
        <fieldset disabled={readOnly || save.busy} className="space-y-5">
          {step === 0 && (
            <>
              <Field label="What do you want to do?">
                <div className="grid gap-2 sm:grid-cols-3">
                  {meta.purposes.map((p) => (
                    <button
                      type="button"
                      key={p}
                      onClick={() => set('purpose')(p)}
                      aria-pressed={v.purpose === p}
                      className={`rounded-2xl p-4 text-left transition ${v.purpose === p ? 'bg-primary text-white shadow-md shadow-primary/20' : 'bg-white ring-1 ring-slate-200 hover:ring-primary/40'}`}
                    >
                      <span className="block font-bold">{PURPOSE_LABELS[p] || p}</span>
                      <span className={`mt-1 block text-xs ${v.purpose === p ? 'text-white/80' : 'text-muted'}`}>{PURPOSE_HINTS[p]}</span>
                    </button>
                  ))}
                </div>
              </Field>
              {v.purpose === 'sale' && (
                <Field label="New booking or resale?" hint="Shown on your listing.">
                  <div className="grid gap-2 sm:grid-cols-2">
                    {TRANSACTION_CHOICES.map(([t, label, hint]) => (
                      <button
                        type="button"
                        key={t}
                        onClick={() => set('transactionType')(t)}
                        aria-pressed={v.transactionType === t}
                        className={`rounded-2xl p-3 text-left transition ${v.transactionType === t ? 'bg-primary-light ring-2 ring-primary' : 'bg-white ring-1 ring-slate-200 hover:ring-primary/40'}`}
                      >
                        <span className={`block font-bold ${v.transactionType === t ? 'text-primary' : 'text-heading'}`}>{label}</span>
                        <span className="mt-0.5 block text-xs text-muted">{hint}</span>
                      </button>
                    ))}
                  </div>
                </Field>
              )}
              <Field label="Property type">
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-6">
                  {KINDS.filter(([c, t]) => !meta.types || meta.types[c]?.includes(t)).map(([c, t, label]) => {
                    const Icon = KIND_ICON[t] || Building2;
                    const on = v.type === t && v.category === c;
                    return (
                      <button type="button" key={t} aria-pressed={on} onClick={() => setV((s) => ({ ...s, category: c, type: t }))}
                        className={`flex flex-col items-center gap-1.5 rounded-2xl px-2 py-3 text-center text-[13px] font-semibold leading-tight transition ${on ? 'bg-primary-light text-primary ring-2 ring-primary' : 'bg-white text-body ring-1 ring-slate-200 hover:ring-primary/40'}`}>
                        <Icon className="h-6 w-6" /> {label}
                      </button>
                    );
                  })}
                </div>
              </Field>
              {isProject && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="title" label="Project name" error={err('title')} hint="Example: Skyline Heights">
                    <TextInput id="title" value={v.title} maxLength={150} onChange={(e) => set('title')(e.target.value)} error={err('title')} />
                  </Field>
                  {(isAdmin || !v.organizationId) && (
                    <Field id="builder" label="Builder / developer name" error={err('builderName')}>
                      <TextInput id="builder" value={v.builderName} maxLength={120} onChange={(e) => set('builderName')(e.target.value)} />
                    </Field>
                  )}
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="city" label="City" error={err('city')} hint="Type a few letters and choose from the list.">
                  <Suggest id="city" value={v.city} load={loadCities} error={err('city')} placeholder="e.g. Nagpur" onChange={(x) => setV((s) => ({ ...s, city: x, stateName: '' }))} onPick={(o) => setV((s) => ({ ...s, city: o.title, stateName: o.state }))} />
                </Field>
                <Field id="stateName" label="State" error={err('stateName')}>
                  <Select id="stateName" value={v.stateName} onChange={set('stateName')} options={[{ value: '', label: 'Choose…' }, ...STATES]} />
                </Field>
                <Field id="locality" label="Locality / area" error={err('locality')} hint="Or type your PIN code here.">
                  <Suggest id="locality" value={v.locality} load={loadAreas} error={err('locality')} placeholder="e.g. Dattawadi or 440023" onChange={set('locality')} onPick={(o) => setV((s) => ({ ...s, locality: o.title, pincode: o.pincode || s.pincode }))} />
                </Field>
                <Field id="pincode" label="PIN code" error={err('pincode')}><TextInput id="pincode" value={v.pincode} onChange={(e) => set('pincode')(e.target.value)} error={err('pincode')} inputMode="numeric" maxLength={6} placeholder="6 digits" /></Field>
              </div>
              {!isAdmin && isNew && companies.length > 0 && (
                <Field id="org" label="List under" hint="Company listings and their leads are shared with your company managers.">
                  <Select id="org" value={v.organizationId} onChange={set('organizationId')} options={[{ value: '', label: 'Myself' }, ...companies.map((c) => ({ value: c.id, label: c.name }))]} />
                </Field>
              )}
            </>
          )}

          {step === 1 && isProject && (
            <>
              <Approvals data={approvals} v={v} set={set} err={err} hideRera />
              <div className="grid gap-4 sm:grid-cols-3">
                <Field id="pstatus" label="Project status" error={err('projectStatus')}>
                  <Select id="pstatus" value={v.projectStatus} onChange={set('projectStatus')} options={[{ value: '', label: 'Choose…' }, ...Object.entries(PROJECT_STATUS_LABELS).map(([value, label]) => ({ value, label }))]} />
                </Field>
                <Field id="pdate" label="Possession (month)" error={err('possessionDate')} hint={v.projectStatus === 'ready' ? 'Optional for ready projects' : 'Expected handover'}>
                  <TextInput id="pdate" type="month" value={v.possessionDate} onChange={(e) => set('possessionDate')(e.target.value)} error={err('possessionDate')} min="2000-01" max="2099-12" />
                </Field>
                <Field id="rera" label={`${approvals?.rera || 'RERA'} number`} error={err('reraNumber')} hint="Needed for most new projects.">
                  <TextInput id="rera" value={v.reraNumber} maxLength={60} onChange={(e) => set('reraNumber')(e.target.value.toUpperCase())} />
                </Field>
              </div>
              <Field label="Unit types on offer" hint="Pick every configuration this project sells.">
                <Chips multiple options={CONFIGURATIONS[v.category] || []} value={v.configurations} onChange={set('configurations')} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-3">
                <NumberInput id="amin" label="Smallest unit (carpet)" value={v.carpetArea} onChange={set('carpetArea')} error={err('carpetArea')} suffix={unitLabel} />
                <NumberInput id="amax" label="Largest unit (carpet)" value={v.areaMax} onChange={set('areaMax')} error={err('areaMax')} suffix={unitLabel} />
                <Field id="unit" label="Area unit"><Select id="unit" value={v.areaUnit} onChange={set('areaUnit')} options={AREA_UNITS} /></Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberInput id="price" label="Starting price (₹)" value={v.price} onChange={set('price')} error={err('price')} hint={v.price ? `Shown as ${inr(v.price)}` : 'Price of the smallest unit'} />
                <NumberInput id="pmax" label="Highest price (₹, optional)" value={v.priceMax} onChange={set('priceMax')} error={err('priceMax')} hint={v.priceMax ? `Shown as ${inr(v.price)} – ${inr(v.priceMax)}` : 'Price of the largest unit'} />
              </div>
            </>
          )}

          {step === 1 && !isProject && (
            <>
              {v.category === 'residential' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="BHK" error={err('bhk')}>
                    <Chips options={BHK_CHOICES.map((b) => b.value)} labels={Object.fromEntries(BHK_CHOICES.map((b) => [b.value, b.label]))} value={v.bhk === '' || v.bhk === null ? '' : String(v.bhk)} onChange={set('bhk')} />
                  </Field>
                  <Field label="Bathrooms" error={err('bathrooms')}>
                    <Chips options={['1', '2', '3', '4', '5']} labels={{ 5: '5+' }} value={v.bathrooms === '' || v.bathrooms === null ? '' : String(v.bathrooms)} onChange={set('bathrooms')} />
                  </Field>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                {isLand ? (
                  <NumberInput id="plot" label="Plot area" value={v.plotArea} onChange={set('plotArea')} error={err('plotArea')} suffix={unitLabel} />
                ) : (
                  <NumberInput id="carpet" label="Carpet area" value={v.carpetArea} onChange={set('carpetArea')} error={err('carpetArea')} suffix={unitLabel} hint="Inside walls. Add super built-up area later if you like." />
                )}
                <Field id="unit" label="Area unit"><Select id="unit" value={v.areaUnit} onChange={set('areaUnit')} options={AREA_UNITS} /></Field>
              </div>
              {!isLand && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <NumberInput id="floor" label="Floor" value={v.floorNo} onChange={set('floorNo')} error={err('floorNo')} min="-3" hint="0 = ground floor" />
                  <NumberInput id="floors" label="Total floors" value={v.totalFloors} onChange={set('totalFloors')} error={err('totalFloors')} />
                  <Field id="furn" label="Furnishing">
                    <Select id="furn" value={v.furnishing} onChange={set('furnishing')} options={[{ value: '', label: 'Choose…' }, { value: 'unfurnished', label: 'Unfurnished' }, { value: 'semi', label: 'Semi-furnished' }, { value: 'full', label: 'Fully furnished' }]} />
                  </Field>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                <p className="font-semibold text-heading">{isRent ? 'Rent' : 'Price'}</p>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <NumberInput id="price" label={isRent ? 'Monthly rent (₹)' : 'Expected price (₹)'} value={v.price} onChange={set('price')} error={err('price')} hint={v.price ? `Shown as ${inr(v.price)}${isRent ? ' / month' : ''}` : undefined} />
                  {isRent && <NumberInput id="dep" label="Security deposit (₹)" value={v.deposit} onChange={set('deposit')} error={err('deposit')} hint={v.deposit && v.price ? `${inr(v.deposit)} · ${+(v.deposit / v.price).toFixed(1)} months' rent` : 'Usually 2–6 months of rent'} />}
                  {isRent && <NumberInput id="maint" label="Maintenance per month (₹, optional)" value={v.maintenance} onChange={set('maintenance')} error={err('maintenance')} hint="Leave empty if it is included in the rent." />}
                  {!isRent && !isLand && (
                    <Field id="poss" label="Possession">
                      <Select id="poss" value={v.possession} onChange={set('possession')} options={[{ value: '', label: 'Choose…' }, { value: 'ready', label: 'Ready to move' }, { value: 'under_construction', label: 'Under construction' }]} />
                    </Field>
                  )}
                  {!isRent && !isLand && v.possession === 'under_construction' && (
                    <Field id="psdate" label="Expected possession (month)" error={err('possessionDate')}>
                      <TextInput id="psdate" type="month" value={v.possessionDate} onChange={(e) => set('possessionDate')(e.target.value)} error={err('possessionDate')} min="2000-01" max="2099-12" />
                    </Field>
                  )}
                </div>
                <div className="mt-3"><Checkbox id="neg" checked={Boolean(v.priceNegotiable)} onChange={set('priceNegotiable')}>{isRent ? 'Rent is negotiable' : 'Price is negotiable'}</Checkbox></div>
              </div>

              {!isLand && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <NumberInput id="cpark" label="Covered parking" value={v.coveredParking} onChange={set('coveredParking')} error={err('coveredParking')} max="50" hint="Basement, stilt or garage. 0 if none." />
                  <NumberInput id="opark" label="Open parking" value={v.openParking} onChange={set('openParking')} error={err('openParking')} max="50" hint="0 if none." />
                </div>
              )}

              {!isRent && <Approvals data={approvals} v={v} set={set} err={err} />}

              {isRent && (
                <div className="space-y-5">
                  <Field id="avail" label="Available from" error={err('availableFrom')} hint="Leave empty if it is available now.">
                    <TextInput id="avail" type="date" value={v.availableFrom} onChange={(e) => set('availableFrom')(e.target.value)} error={err('availableFrom')} min="2020-01-01" max="2099-12-31" />
                  </Field>
                  {v.category !== 'land' && (
                    <Field label={v.category === 'commercial' ? 'Lease to' : 'Who can rent it?'} hint="Shown clearly on your listing, so only the right people call.">
                      <Chips options={tenants.map((t) => t.value)} labels={Object.fromEntries(tenants.map((t) => [t.value, t.label]))} value={v.preferredTenants} onChange={set('preferredTenants')} />
                    </Field>
                  )}
                </div>
              )}
            </>
          )}

          {step === 2 && !isNew && (
            <>
              {mediaSave.error && <Alert>{mediaSave.error}</Alert>}
              <div>
                <h3 className="mb-1 font-semibold text-heading">Photos <span className="font-normal text-muted">({images.length}/{MAX_PHOTOS})</span></h3>
                <p className="mb-3 text-[13px] text-muted">Add at least one. Listings with 5 or more bright photos of every room get far more enquiries. The first photo is the cover.</p>
                {images.length > 0 && <div className="mb-3"><MediaList items={images} fileUrl={adapter.fileUrl} onChange={(list, local) => replaceKind('image', list, local)} disabled={readOnly} /></div>}
                <Uploader
                  enhance
                  label="Add photos"
                  hint="JPG, PNG or WebP up to 15 MB each. Never cropped, saved as WebP automatically."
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
            <>
              <Alert tone="info">Everything here is optional. More details help buyers decide faster, and you can add them any time.</Alert>
              {!isProject && (
                <Field id="title" label="Listing title" error={err('title')} hint={`We named it from your details. ${titleHint}`}>
                  <TextInput id="title" value={v.title} maxLength={150} onChange={(e) => set('title')(e.target.value)} error={err('title')} />
                </Field>
              )}
              <Field id="desc" label="Description" error={err('description')} hint={`${v.description.length} / 5000. Leave empty and we write a short one from your details. ${isProject ? 'Describe the towers, clubhouse, location advantages, bank approvals and payment plans.' : 'Describe the layout, light, nearby schools, transport and what makes it special.'}`}>
                <TextArea id="desc" value={v.description} onChange={(e) => set('description')(e.target.value)} className="min-h-[120px]" maxLength={5000} />
              </Field>
              {adapter.describe && !isNew && !readOnly && <AiWriter write={async () => { if (listing?.state === 'draft') await adapter.update(id, toPayload(v)); return adapter.describe(id); }} onUse={set('description')} />}
              <Field label={isProject ? 'Project amenities' : 'Amenities'}>
                <Chips multiple options={AMENITIES} value={v.amenities} onChange={set('amenities')} />
              </Field>

              {!isProject && !isLand && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <NumberInput id="super" label="Super built-up area" value={v.superArea} onChange={set('superArea')} error={err('superArea')} suffix={unitLabel} />
                  {v.category === 'residential' && <NumberInput id="balc" label="Balconies" value={v.balconies} onChange={set('balconies')} error={err('balconies')} max="20" />}
                  {!isRent && (
                    <Field id="age" label="Property age">
                      <Select id="age" value={v.propertyAge} onChange={set('propertyAge')} options={[{ value: '', label: 'Not specified' }, { value: 'new', label: 'New' }, { value: '0-1', label: 'Under 1 year' }, { value: '1-5', label: '1–5 years' }, { value: '5-10', label: '5–10 years' }, { value: '10+', label: '10+ years' }]} />
                    </Field>
                  )}
                </div>
              )}
              {!isProject && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field id="facing" label="Facing">
                    <Select id="facing" value={v.facing} onChange={set('facing')} options={meta.facing.map((f) => ({ value: f, label: f ? f.replace(/(^|-)\w/g, (c) => c.toUpperCase()) : 'Not specified' }))} />
                  </Field>
                  {!isRent && <NumberInput id="maint" label="Maintenance per month (₹)" value={v.maintenance} onChange={set('maintenance')} error={err('maintenance')} />}
                  {v.purpose === 'sale' && (
                    <Field id="own" label="Ownership">
                      <Select id="own" value={v.ownership} onChange={set('ownership')} options={OWNERSHIP_CHOICES} />
                    </Field>
                  )}
                </div>
              )}
              {!isProject && v.category === 'residential' && (
                <Field label="Other rooms" hint="Pick any that the home has.">
                  <Chips multiple options={OTHER_ROOMS} value={v.otherRooms} onChange={set('otherRooms')} />
                </Field>
              )}
              {isProject && (
                <div className="grid gap-4 sm:grid-cols-4">
                  <NumberInput id="units" label="Total units" value={v.totalUnits} onChange={set('totalUnits')} error={err('totalUnits')} />
                  <NumberInput id="towers" label="Towers / buildings" value={v.totalTowers} onChange={set('totalTowers')} error={err('totalTowers')} />
                  <NumberInput id="floors" label="Floors per tower" value={v.totalFloors} onChange={set('totalFloors')} error={err('totalFloors')} />
                  <NumberInput id="parea" label="Project land" value={v.projectArea} onChange={set('projectArea')} error={err('projectArea')} suffix="acres" step="any" />
                </div>
              )}

              <div className="space-y-4 rounded-2xl border border-slate-200 p-4">
                <p className="font-semibold text-heading">Exact location</p>
                <p className="-mt-3 text-[13px] text-muted">Standing at the property? Use your location and the map pin is exact. Otherwise we show the area only.</p>
                <Field id="address" label={isProject ? 'Site address' : 'Full address'} hint="Not shown on the website. Used for site visits and verification.">
                  <TextArea id="address" value={v.address} onChange={(e) => set('address')(e.target.value)} className="min-h-[72px]" maxLength={300} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <NumberInput id="lat" label="Latitude" value={v.latitude} onChange={set('latitude')} error={err('latitude')} step="any" min="-90" />
                  <NumberInput id="lng" label="Longitude" value={v.longitude} onChange={set('longitude')} error={err('longitude')} step="any" min="-180" />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    onClick={() =>
                      navigator.geolocation?.getCurrentPosition(
                        (pos) => setV((s) => ({ ...s, latitude: pos.coords.latitude.toFixed(6), longitude: pos.coords.longitude.toFixed(6) })),
                        () => save.setError('Location permission was denied. You can type the coordinates instead.')
                      )
                    }
                  >
                    <LocateFixed className="h-4 w-4" /> Use my current location
                  </Button>
                  {v.latitude && v.longitude && (
                    <a className="inline-flex items-center gap-1 text-sm font-medium text-primary" href={`https://www.openstreetmap.org/?mlat=${v.latitude}&mlon=${v.longitude}#map=17/${v.latitude}/${v.longitude}`} target="_blank" rel="noreferrer">
                      <MapPin className="h-4 w-4" /> Check on map
                    </a>
                  )}
                </div>
              </div>

              {/* Buyers reach this number from the Call and WhatsApp buttons. It is
                  never printed on the page: they get it after leaving their own details. */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                <p className="font-semibold text-heading">Who should {isRent ? 'tenants' : 'buyers'} contact?</p>
                <p className="mt-0.5 text-xs text-muted">
                  Used by the Call and WhatsApp buttons. People see it only after sharing their own name and mobile, and every contact shows up in Leads.
                </p>
                {defaultContact?.phone && !v.contactPhone && (
                  <p className="mt-2 rounded-xl bg-white px-3 py-2 text-[13px] text-body ring-1 ring-slate-200">
                    Leave these empty to use your account: <strong className="text-heading">{defaultName}</strong>, <strong className="text-heading">{defaultContact.phone}</strong>. Fill them in only for a different person or number.
                  </p>
                )}
                <div className="mt-3 grid gap-4 sm:grid-cols-3">
                  <Field id="cname" label="Contact name" error={err('contactName')}>
                    <TextInput id="cname" value={v.contactName} maxLength={80} onChange={(e) => set('contactName')(e.target.value)} placeholder={isAdmin ? 'e.g. HomiqueGuide Sales' : defaultName || 'Your name'} error={err('contactName')} />
                  </Field>
                  <Field id="cphone" label="Mobile number" error={err('contactPhone')} hint={isAdmin ? "Empty: the lister's or HomiqueGuide's number" : defaultContact?.phone ? `Empty: ${defaultContact.phone} (your account)` : 'Empty: your account mobile number'}>
                    <TextInput id="cphone" type="tel" inputMode="tel" autoComplete="tel" value={v.contactPhone} maxLength={20} onChange={(e) => set('contactPhone')(e.target.value)} placeholder={defaultContact?.phone || '98765 43210'} error={err('contactPhone')} />
                  </Field>
                  <Field id="wphone" label="WhatsApp number" error={err('whatsappPhone')} hint="Empty: same as the mobile number">
                    <TextInput id="wphone" type="tel" inputMode="tel" value={v.whatsappPhone} maxLength={20} onChange={(e) => set('whatsappPhone')(e.target.value)} placeholder="98765 43210" error={err('whatsappPhone')} />
                  </Field>
                </div>
              </div>

              {!isNew && (
                <>
                  {mediaSave.error && <Alert>{mediaSave.error}</Alert>}
                  <div>
                    <h3 className="mb-2 font-semibold text-heading">Floor plans</h3>
                    {plans.length > 0 && <div className="mb-3"><MediaList items={plans} fileUrl={adapter.fileUrl} onChange={(list, local) => replaceKind('floor_plan', list, local)} disabled={readOnly} /></div>}
                    <Uploader label="Add floor plan" hint="Image or PDF" accept="image/*,application/pdf" use="listing" upload={uploadFor} disabled={readOnly}
                      onUploaded={(files) => replaceKind('floor_plan', [...plans, ...files.map((f) => ({ url: f.url, caption: '' }))])} />
                  </div>
                  <div>
                    <h3 className="mb-1 font-semibold text-heading">Documents</h3>
                    <p className="mb-2 text-[13px] text-muted">{isRent ? 'Electricity bill or society NOC.' : 'Brochure, sale deed or RERA certificate.'} Not shown on the website: only you and our review team see these.</p>
                    {docs.length > 0 && <div className="mb-3"><MediaList items={docs} fileUrl={adapter.fileUrl} onChange={(list, local) => replaceKind('document', list, local)} disabled={readOnly} /></div>}
                    <Uploader label="Add document" hint="PDF up to 10 MB, or a photo" accept="application/pdf,image/*" use="document" upload={uploadFor} disabled={readOnly}
                      onUploaded={(files) => replaceKind('document', [...docs, ...files.map((f) => ({ url: f.url, caption: '' }))])} />
                  </div>
                </>
              )}
              <Field id="video" label="Video tour link" error={err('videoUrl')} hint="YouTube or Vimeo link">
                <TextInput id="video" value={v.videoUrl} onChange={(e) => set('videoUrl')(e.target.value)} placeholder="https://youtu.be/…" error={err('videoUrl')} />
              </Field>
            </>
          )}

          {step === 4 && listing && (
            <div className="space-y-5">
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="h-40 w-full shrink-0 overflow-hidden rounded-2xl bg-slate-100 sm:w-60">
                  {listing.coverUrl && <img src={adapter.fileUrl(thumbOf(listing.coverUrl))} alt="" className="h-full w-full object-contain" />}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">{PURPOSE_LABELS[listing.purpose]} · {TYPE_LABELS[listing.type] || listing.type}</p>
                  <p className="mt-1 text-xl font-bold text-heading">{listing.title}</p>
                  <p className="mt-1 text-sm text-muted">{[listing.locality, listing.city].filter(Boolean).join(', ')}</p>
                  <p className="mt-2 text-lg font-extrabold text-primary">{priceText(listing)}</p>
                  <p className="mt-1 text-sm text-body">
                    {(listing.purpose === 'project'
                      ? [listing.configurations?.join(', '), listing.projectStatus && PROJECT_STATUS_LABELS[listing.projectStatus], listing.reraNumber && `RERA ${listing.reraNumber}`]
                      : [listing.bhk != null && `${listing.bhk} BHK`, listing.carpetArea && `${listing.carpetArea} ${listing.areaUnit} carpet`, listing.plotArea && `${listing.plotArea} ${listing.areaUnit} plot`]
                    )
                      .concat(`${listing.images.length} photos`)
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
                  <p className="flex items-start gap-2 text-sm text-primary-deep"><Info className="mt-0.5 h-4 w-4 shrink-0" /> Our team checks every listing for correct details and real photos before it appears on the website. You will get a notification with the result.</p>
                  <Button variant="primary" className="mt-3" onClick={() => finish('submit')} disabled={save.busy}>{save.busy ? <Spinner /> : <Send className="h-4 w-4" />} Submit for review</Button>
                </div>
              ) : null}
              {listing.history?.length > 0 && (
                <div>
                  <h3 className="mb-2 font-semibold text-heading">History</h3>
                  <ul className="space-y-2 text-sm">
                    {listing.history.map((h, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="w-36 shrink-0 text-muted">{new Date(`${h.created_at.replace(' ', 'T')}Z`).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                        <span className="capitalize text-heading">{h.action.replace('_', ' ')}</span>
                        {h.note && <span className="text-body">— {h.note}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </fieldset>

        {save.error && <div className="mt-5"><Alert>{save.error}</Alert></div>}

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5">
          <Button disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft className="h-4 w-4" /> Back</Button>
          {step < REVIEW && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {readOnly ? (
                <Button onClick={() => setStep(step + 1)}>Next <ArrowRight className="h-4 w-4" /></Button>
              ) : step === 2 ? (
                <>
                  <Button onClick={() => persist(3)} disabled={save.busy || mediaSave.busy}>Add more details</Button>
                  <Button variant="primary" onClick={() => persist(REVIEW)} disabled={save.busy || mediaSave.busy || images.length === 0}>
                    {save.busy || mediaSave.busy ? <Spinner /> : null} Continue to submit <ArrowRight className="h-4 w-4" />
                  </Button>
                </>
              ) : (
                <Button variant="primary" onClick={() => persist(step === 3 ? REVIEW : step + 1)} disabled={save.busy}>
                  {save.busy ? <Spinner /> : <Check className="h-4 w-4" />} {isNew ? 'Continue' : step === 3 ? 'Save and review' : 'Save and continue'} <ArrowRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          )}
        </div>
      </section>
      </div>
      </div>
    </div>
  );
}
