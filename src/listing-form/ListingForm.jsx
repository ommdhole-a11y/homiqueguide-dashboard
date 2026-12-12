// The property listing form, used unchanged by the user dashboard and the
// admin panel (the admin copy is synced from here: npm run sync:listing-form).
// Everything app-specific comes in through `adapter`:
//   meta(), get(id), create(body), update(id, body), saveMedia(id, items),
//   upload(file, use, listingId) -> { url, kind }   use: 'listing' | 'document'
//     (listingId lets the server name photos after the listing, for SEO)
//   fileUrl(url), publicUrl(listing)
//   owner mode: submit(id)        admin mode: publish(id), unpublish(id)

import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, Check, ImagePlus, FileText, Trash2, ChevronLeft, ChevronRight, Send, MapPin, ExternalLink, Info, Star,
  LocateFixed, EyeOff, Globe,
} from 'lucide-react';
import { Alert, Badge, Button, Checkbox, Chips, Field, Loading, Select, Spinner, TextArea, TextInput, cls, useAction } from './ui';
import {
  AMENITIES, AREA_UNITS, CATEGORY_LABELS, CONFIGURATIONS, PROJECT_STATUS_LABELS, PURPOSE_HINTS, PURPOSE_LABELS, STATE, TYPE_LABELS,
  inr, priceText, thumbOf,
} from './options';

export const STEPS = ['Basics', 'Location', 'Details', 'Price & contact', 'Amenities', 'Photos & files', 'Review'];
const MAX_PHOTOS = 30;

const EMPTY = {
  purpose: 'sale', category: 'residential', type: 'Apartment', title: '', organizationId: '', builderName: '',
  city: '', locality: '', address: '', pincode: '', latitude: '', longitude: '',
  bhk: '', bathrooms: '', balconies: '', furnishing: '', floorNo: '', totalFloors: '', facing: '',
  carpetArea: '', areaMax: '', superArea: '', plotArea: '', areaUnit: 'sqft', possession: '', propertyAge: '',
  projectStatus: '', possessionDate: '', reraNumber: '', configurations: [], totalUnits: '', totalTowers: '', projectArea: '',
  price: '', priceMax: '', priceNegotiable: false, maintenance: '', deposit: '',
  amenities: [], description: '', videoUrl: '',
  contactName: '', contactPhone: '', whatsappPhone: '',
};
const NUMBERS = [
  'bhk', 'bathrooms', 'balconies', 'floorNo', 'totalFloors', 'carpetArea', 'areaMax', 'superArea', 'plotArea', 'price', 'priceMax',
  'maintenance', 'deposit', 'latitude', 'longitude', 'totalUnits', 'totalTowers', 'projectArea',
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

// Uploads one file at a time (keeps the single-core server responsive) and
// reports progress. Every photo is converted to WebP on the server.
function Uploader({ label, accept, use, upload, onUploaded, disabled, hint, max = Infinity }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(0);
  const [errs, setErrs] = useState([]);
  const pick = async (files) => {
    setErrs([]);
    const list = [...files].slice(0, max);
    const skipped = files.length - list.length;
    setBusy(list.length);
    const done = [];
    const failed = skipped > 0 ? [`${skipped} file(s) skipped: the limit is ${MAX_PHOTOS} photos.`] : [];
    for (const f of list) {
      try {
        done.push(await upload(f, use));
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
      {errs.map((e) => <p key={e} className="mt-2 text-[13px] text-danger">{e}</p>)}
    </div>
  );
}

export default function ListingForm({ adapter, mode = 'owner', id, step: rawStep, setStep, onCreated, companies = [], defaultOrgId = '' }) {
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
      if (r.wentBackToDraft) setNotice('Your changes were saved. The listing is hidden until you submit it and it is approved again.');
      return r;
    });
    if (res && !isNew) setStep(nextStep);
  }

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
  const isProject = v.purpose === 'project';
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

      <Stepper step={step} setStep={setStep} canJump={!isNew} />

      <section className={`${cls.card} p-5`}>
        <fieldset disabled={readOnly || save.busy} className="space-y-5">
          {step === 0 && (
            <>
              <Field label="What do you want to list?">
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
              <Field label="Property category"><Chips options={meta.categories} value={v.category} onChange={set('category')} labels={CATEGORY_LABELS} /></Field>
              <Field label="Property type"><Chips options={types} value={v.type} onChange={set('type')} labels={TYPE_LABELS} /></Field>
              <Field id="title" label={isProject ? 'Project name and title' : 'Listing title'} error={err('title')} hint={titleHint}>
                <TextInput id="title" value={v.title} maxLength={150} onChange={(e) => set('title')(e.target.value)} error={err('title')} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                {isProject && (isAdmin || !v.organizationId) && (
                  <Field id="builder" label="Builder / developer name" error={err('builderName')}>
                    <TextInput id="builder" value={v.builderName} maxLength={120} onChange={(e) => set('builderName')(e.target.value)} />
                  </Field>
                )}
                {!isAdmin && isNew && companies.length > 0 && (
                  <Field id="org" label="List under" hint="Company listings and their leads are shared with your company managers.">
                    <Select id="org" value={v.organizationId} onChange={set('organizationId')} options={[{ value: '', label: 'Myself' }, ...companies.map((c) => ({ value: c.id, label: c.name }))]} />
                  </Field>
                )}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="city" label="City" error={err('city')}><TextInput id="city" value={v.city} onChange={(e) => set('city')(e.target.value)} error={err('city')} /></Field>
                <Field id="locality" label="Locality / area" error={err('locality')}><TextInput id="locality" value={v.locality} onChange={(e) => set('locality')(e.target.value)} error={err('locality')} /></Field>
              </div>
              <Field id="address" label={isProject ? 'Site address' : 'Full address'} hint="Not shown on the website. Used for site visits and verification.">
                <TextArea id="address" value={v.address} onChange={(e) => set('address')(e.target.value)} className="min-h-[72px]" maxLength={300} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field id="pincode" label="PIN code" error={err('pincode')}><TextInput id="pincode" value={v.pincode} onChange={(e) => set('pincode')(e.target.value)} error={err('pincode')} inputMode="numeric" maxLength={6} /></Field>
                <NumberInput id="lat" label="Latitude (optional)" value={v.latitude} onChange={set('latitude')} error={err('latitude')} step="any" min="-90" />
                <NumberInput id="lng" label="Longitude (optional)" value={v.longitude} onChange={set('longitude')} error={err('longitude')} step="any" min="-180" />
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
            </>
          )}

          {step === 2 && isProject && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field id="pstatus" label="Project status" error={err('projectStatus')}>
                  <Select id="pstatus" value={v.projectStatus} onChange={set('projectStatus')} options={[{ value: '', label: 'Choose…' }, ...Object.entries(PROJECT_STATUS_LABELS).map(([value, label]) => ({ value, label }))]} />
                </Field>
                <Field id="pdate" label="Possession (month)" error={err('possessionDate')} hint={v.projectStatus === 'ready' ? 'Optional for ready projects' : 'Expected handover'}>
                  <TextInput id="pdate" type="month" value={v.possessionDate} onChange={(e) => set('possessionDate')(e.target.value)} error={err('possessionDate')} min="2000-01" max="2099-12" />
                </Field>
                <Field id="rera" label="RERA number" error={err('reraNumber')} hint="Shown on the listing. Needed for most new projects.">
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
              <div className="grid gap-4 sm:grid-cols-4">
                <NumberInput id="units" label="Total units" value={v.totalUnits} onChange={set('totalUnits')} error={err('totalUnits')} />
                <NumberInput id="towers" label="Towers / buildings" value={v.totalTowers} onChange={set('totalTowers')} error={err('totalTowers')} />
                <NumberInput id="floors" label="Floors per tower" value={v.totalFloors} onChange={set('totalFloors')} error={err('totalFloors')} />
                <NumberInput id="parea" label="Project land" value={v.projectArea} onChange={set('projectArea')} error={err('projectArea')} suffix="acres" step="any" />
              </div>
            </>
          )}

          {step === 2 && !isProject && (
            <>
              {v.category === 'residential' && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <NumberInput id="bhk" label="BHK" value={v.bhk} onChange={set('bhk')} error={err('bhk')} max="20" hint="Use 0 for a studio / 1 RK" />
                  <NumberInput id="bath" label="Bathrooms" value={v.bathrooms} onChange={set('bathrooms')} error={err('bathrooms')} max="20" />
                  <NumberInput id="balc" label="Balconies" value={v.balconies} onChange={set('balconies')} error={err('balconies')} max="20" />
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-3">
                {isLand ? (
                  <NumberInput id="plot" label="Plot area" value={v.plotArea} onChange={set('plotArea')} error={err('plotArea')} suffix={unitLabel} />
                ) : (
                  <>
                    <NumberInput id="carpet" label="Carpet area" value={v.carpetArea} onChange={set('carpetArea')} error={err('carpetArea')} suffix={unitLabel} />
                    <NumberInput id="super" label="Super built-up area" value={v.superArea} onChange={set('superArea')} error={err('superArea')} suffix={unitLabel} />
                  </>
                )}
                <Field id="unit" label="Area unit"><Select id="unit" value={v.areaUnit} onChange={set('areaUnit')} options={AREA_UNITS} /></Field>
              </div>
              {!isLand && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <NumberInput id="floor" label="Floor" value={v.floorNo} onChange={set('floorNo')} error={err('floorNo')} min="-3" hint="0 = ground floor" />
                  <NumberInput id="floors" label="Total floors" value={v.totalFloors} onChange={set('totalFloors')} error={err('totalFloors')} />
                  <Field id="facing" label="Facing">
                    <Select id="facing" value={v.facing} onChange={set('facing')} options={meta.facing.map((f) => ({ value: f, label: f ? f.replace(/(^|-)\w/g, (c) => c.toUpperCase()) : 'Not specified' }))} />
                  </Field>
                </div>
              )}
              {!isLand && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field id="furn" label="Furnishing">
                    <Select id="furn" value={v.furnishing} onChange={set('furnishing')} options={[{ value: '', label: 'Not specified' }, { value: 'unfurnished', label: 'Unfurnished' }, { value: 'semi', label: 'Semi-furnished' }, { value: 'full', label: 'Fully furnished' }]} />
                  </Field>
                  <Field id="poss" label={isRent ? 'Available' : 'Possession'}>
                    <Select id="poss" value={v.possession} onChange={set('possession')} options={[{ value: '', label: 'Not specified' }, { value: 'ready', label: isRent ? 'Ready to move in' : 'Ready to move' }, { value: 'under_construction', label: 'Under construction' }]} />
                  </Field>
                  <Field id="age" label="Property age">
                    <Select id="age" value={v.propertyAge} onChange={set('propertyAge')} options={[{ value: '', label: 'Not specified' }, { value: 'new', label: 'New' }, { value: '0-1', label: 'Under 1 year' }, { value: '1-5', label: '1–5 years' }, { value: '5-10', label: '5–10 years' }, { value: '10+', label: '10+ years' }]} />
                  </Field>
                </div>
              )}
              {isLand && (
                <Field id="facing" label="Facing">
                  <Select id="facing" value={v.facing} onChange={set('facing')} options={meta.facing.map((f) => ({ value: f, label: f ? f.replace(/(^|-)\w/g, (c) => c.toUpperCase()) : 'Not specified' }))} />
                </Field>
              )}
            </>
          )}

          {step === 3 && (
            <>
              {isProject ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <NumberInput id="price" label="Starting price (₹)" value={v.price} onChange={set('price')} error={err('price')} hint={v.price ? `Shown as ${inr(v.price)}` : 'Price of the smallest unit'} />
                  <NumberInput id="pmax" label="Highest price (₹, optional)" value={v.priceMax} onChange={set('priceMax')} error={err('priceMax')} hint={v.priceMax ? `Shown as ${inr(v.price)} – ${inr(v.priceMax)}` : 'Price of the largest unit'} />
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <NumberInput id="price" label={isRent ? 'Monthly rent (₹)' : 'Expected price (₹)'} value={v.price} onChange={set('price')} error={err('price')} hint={v.price ? `Shown as ${inr(v.price)}${isRent ? ' / month' : ''}` : undefined} />
                  {isRent && <NumberInput id="dep" label="Security deposit (₹)" value={v.deposit} onChange={set('deposit')} error={err('deposit')} hint={v.deposit ? inr(v.deposit) : undefined} />}
                </div>
              )}
              <Checkbox id="neg" checked={Boolean(v.priceNegotiable)} onChange={set('priceNegotiable')}>Price is negotiable</Checkbox>
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberInput id="maint" label="Maintenance per month (₹, optional)" value={v.maintenance} onChange={set('maintenance')} error={err('maintenance')} />
              </div>

              {/* Buyers reach this number from the Call and WhatsApp buttons. It is
                  never printed on the page: they get it after leaving their own details. */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                <p className="font-semibold text-heading">Who should buyers contact?</p>
                <p className="mt-0.5 text-xs text-muted">
                  Used by the Call and WhatsApp buttons on the listing. Buyers see it only after sharing their own name and mobile, and every contact shows up in Leads.
                </p>
                <div className="mt-3 grid gap-4 sm:grid-cols-3">
                  <Field id="cname" label="Contact name (optional)" error={err('contactName')}>
                    <TextInput id="cname" value={v.contactName} maxLength={80} onChange={(e) => set('contactName')(e.target.value)} placeholder={isAdmin ? 'e.g. HomiqueGuide Sales' : 'Your name'} error={err('contactName')} />
                  </Field>
                  <Field id="cphone" label="Mobile number" error={err('contactPhone')} hint={isAdmin ? "Empty: the lister's or HomiqueGuide's number" : 'Empty: your account mobile number'}>
                    <TextInput id="cphone" type="tel" inputMode="tel" autoComplete="tel" value={v.contactPhone} maxLength={20} onChange={(e) => set('contactPhone')(e.target.value)} placeholder="98765 43210" error={err('contactPhone')} />
                  </Field>
                  <Field id="wphone" label="WhatsApp number (optional)" error={err('whatsappPhone')} hint="Empty: same as the mobile number">
                    <TextInput id="wphone" type="tel" inputMode="tel" value={v.whatsappPhone} maxLength={20} onChange={(e) => set('whatsappPhone')(e.target.value)} placeholder="98765 43210" error={err('whatsappPhone')} />
                  </Field>
                </div>
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <Field label={isProject ? 'Project amenities' : 'Amenities'}>
                <Chips multiple options={AMENITIES} value={v.amenities} onChange={set('amenities')} />
              </Field>
              <Field id="desc" label="Description" error={err('description')} hint={`${v.description.length} / 5000. ${isProject ? 'Describe the towers, clubhouse, location advantages, bank approvals and payment plans.' : 'Describe the layout, light, nearby schools, transport and what makes it special.'}`}>
                <TextArea id="desc" value={v.description} onChange={(e) => set('description')(e.target.value)} className="min-h-[160px]" maxLength={5000} />
              </Field>
            </>
          )}

          {step === 5 && !isNew && (
            <>
              {mediaSave.error && <Alert>{mediaSave.error}</Alert>}
              <div>
                <h3 className="mb-2 font-semibold text-heading">Photos <span className="font-normal text-muted">({images.length}/{MAX_PHOTOS})</span></h3>
                {images.length > 0 && <div className="mb-3"><MediaList items={images} fileUrl={adapter.fileUrl} onChange={(list, local) => replaceKind('image', list, local)} disabled={readOnly} /></div>}
                <Uploader
                  label="Add photos"
                  hint="JPG, PNG or WebP up to 15 MB each. Photos are never cropped and are saved as WebP automatically. The first photo is the cover."
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  use="listing"
                  upload={uploadFor}
                  max={MAX_PHOTOS - images.length}
                  disabled={readOnly || images.length >= MAX_PHOTOS}
                  onUploaded={(files) => replaceKind('image', [...images, ...files.filter((f) => f.kind === 'image').map((f) => ({ url: f.url, caption: '' }))])}
                />
              </div>
              <div>
                <h3 className="mb-2 font-semibold text-heading">Floor plans</h3>
                {plans.length > 0 && <div className="mb-3"><MediaList items={plans} fileUrl={adapter.fileUrl} onChange={(list, local) => replaceKind('floor_plan', list, local)} disabled={readOnly} /></div>}
                <Uploader label="Add floor plan" hint="Image or PDF" accept="image/*,application/pdf" use="listing" upload={uploadFor} disabled={readOnly}
                  onUploaded={(files) => replaceKind('floor_plan', [...plans, ...files.map((f) => ({ url: f.url, caption: '' }))])} />
              </div>
              <div>
                <h3 className="mb-1 font-semibold text-heading">Documents</h3>
                <p className="mb-2 text-[13px] text-muted">Brochure, sale deed or RERA certificate. Not shown on the website: only the listing owner and our review team see these.</p>
                {docs.length > 0 && <div className="mb-3"><MediaList items={docs} fileUrl={adapter.fileUrl} onChange={(list, local) => replaceKind('document', list, local)} disabled={readOnly} /></div>}
                <Uploader label="Add document" hint="PDF up to 10 MB, or a photo" accept="application/pdf,image/*" use="document" upload={uploadFor} disabled={readOnly}
                  onUploaded={(files) => replaceKind('document', [...docs, ...files.map((f) => ({ url: f.url, caption: '' }))])} />
              </div>
              <Field id="video" label="Video tour link (optional)" error={err('videoUrl')} hint="YouTube or Vimeo link">
                <TextInput id="video" value={v.videoUrl} onChange={(e) => set('videoUrl')(e.target.value)} placeholder="https://youtu.be/…" error={err('videoUrl')} />
              </Field>
            </>
          )}

          {step === 6 && listing && (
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
          {step < STEPS.length - 1 &&
            (readOnly ? (
              <Button onClick={() => setStep(step + 1)}>Next <ArrowRight className="h-4 w-4" /></Button>
            ) : step === 5 ? (
              <Button variant="primary" onClick={() => persist(6)} disabled={save.busy || mediaSave.busy}>
                {save.busy || mediaSave.busy ? <Spinner /> : null} Save and review <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button variant="primary" onClick={() => persist(step + 1)} disabled={save.busy}>
                {save.busy ? <Spinner /> : <Check className="h-4 w-4" />} {isNew ? 'Save draft and continue' : 'Save and continue'} <ArrowRight className="h-4 w-4" />
              </Button>
            ))}
        </div>
      </section>
    </div>
  );
}
