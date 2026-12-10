import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, Check, ImagePlus, FileText, Trash2, ChevronUp, ChevronDown, Send, MapPin, ExternalLink, Info, Star, LocateFixed,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { app, fileUrl, uploadFile } from '../../lib/api';
import { inr, fmtDateTime } from '../../lib/format';
import { STATE, AMENITIES, publicUrl } from '../../lib/listing';
import { Card, Badge, Loading, Select, TextArea, useAction, ErrorBox } from '../../components/kit';
import { Alert, Field, TextInput, Spinner, Checkbox } from '../../components/ui';

const STEPS = ['Basics', 'Location', 'Details', 'Price', 'Amenities', 'Photos & files', 'Review'];

const EMPTY = {
  purpose: 'sale', category: 'residential', type: 'Apartment', title: '', region: 'India', organizationId: '',
  city: '', locality: '', address: '', pincode: '', latitude: '', longitude: '',
  bhk: '', bathrooms: '', balconies: '', furnishing: '', floorNo: '', totalFloors: '', facing: '',
  carpetArea: '', superArea: '', plotArea: '', areaUnit: 'sqft', possession: '', propertyAge: '',
  price: '', priceNegotiable: false, maintenance: '', deposit: '',
  amenities: [], description: '', videoUrl: '',
};

const fromListing = (p) => {
  const v = { ...EMPTY };
  for (const k of Object.keys(EMPTY)) if (p[k] !== undefined && p[k] !== null) v[k] = p[k];
  v.organizationId = p.organizationId || '';
  return v;
};

const toPayload = (v) => {
  const out = { ...v };
  for (const k of ['bhk', 'bathrooms', 'balconies', 'floorNo', 'totalFloors', 'carpetArea', 'superArea', 'plotArea', 'price', 'maintenance', 'deposit', 'latitude', 'longitude']) {
    out[k] = v[k] === '' ? null : Number(v[k]);
  }
  delete out.organizationId;
  return out;
};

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

function NumberInput({ id, label, value, onChange, error, suffix, ...props }) {
  return (
    <Field id={id} label={label} error={error}>
      <div className="relative">
        <TextInput id={id} type="number" inputMode="decimal" min="0" value={value} onChange={(e) => onChange(e.target.value)} error={error} className={suffix ? 'pr-14' : ''} {...props} />
        {suffix && <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-muted">{suffix}</span>}
      </div>
    </Field>
  );
}

function Chips({ options, value, onChange, labels = {} }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          type="button"
          key={o}
          onClick={() => onChange(o)}
          aria-pressed={value === o}
          className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${value === o ? 'bg-primary text-white shadow-md shadow-primary/20' : 'bg-white text-body ring-1 ring-slate-200 hover:ring-primary/40'}`}
        >
          {labels[o] || o}
        </button>
      ))}
    </div>
  );
}

function MediaList({ items, onChange, disabled }) {
  const move = (i, d) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((m, i) => (
        <li key={m.url} className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
          {m.url.endsWith('.pdf') ? (
            <a href={fileUrl(m.url)} target="_blank" rel="noreferrer" className="flex aspect-[4/3] flex-col items-center justify-center gap-1 text-sm text-body">
              <FileText className="h-8 w-8 text-primary" /> PDF
            </a>
          ) : (
            <img src={fileUrl(m.url)} alt={m.caption || ''} className="aspect-[4/3] w-full object-cover" />
          )}
          {i === 0 && m.kind === 'image' && <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-heading/80 px-2 py-0.5 text-[11px] font-semibold text-white"><Star className="h-3 w-3" /> Cover</span>}
          {!disabled && (
            <div className="flex items-center justify-between gap-1 border-t border-slate-200 bg-white p-1.5">
              <input
                className="min-w-0 flex-1 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Caption"
                value={m.caption || ''}
                maxLength={120}
                onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)), true)}
                onBlur={() => onChange(items)}
                aria-label="Caption"
              />
              <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1 text-muted hover:bg-slate-100 disabled:opacity-30" aria-label="Move earlier"><ChevronUp className="h-4 w-4" /></button>
              <button type="button" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="rounded p-1 text-muted hover:bg-slate-100 disabled:opacity-30" aria-label="Move later"><ChevronDown className="h-4 w-4" /></button>
              <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} className="rounded p-1 text-danger hover:bg-danger/5" aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function Uploader({ label, accept, multiple, onUploaded, disabled, hint }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(0);
  const [err, setErr] = useState('');
  const pick = async (files) => {
    setErr('');
    const list = [...files];
    setBusy(list.length);
    const done = [];
    for (const f of list) {
      try {
        done.push(await uploadFile(f));
      } catch (e) {
        setErr(`${f.name}: ${e.message}`);
      }
      setBusy((b) => b - 1);
    }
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
        <span className="font-semibold text-heading">{busy ? `Uploading ${busy}…` : label}</span>
        {hint && <span className="text-xs text-muted">{hint}</span>}
        <input ref={ref} type="file" accept={accept} multiple={multiple} className="sr-only" onChange={(e) => pick(e.target.files)} disabled={disabled || busy > 0} />
      </label>
      {err && <p className="mt-2 text-[13px] text-danger">{err}</p>}
    </div>
  );
}

export default function PropertyWizard() {
  const { id } = useParams();
  const isNew = !id;
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { account } = useAuth();
  const [meta, setMeta] = useState(null);
  const [listing, setListing] = useState(null);
  const [v, setV] = useState(EMPTY);
  const [media, setMedia] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const [missing, setMissing] = useState([]);
  const step = Math.min(Number(params.get('step') || 0), STEPS.length - 1);
  const setStep = (s) => setParams((p) => { p.set('step', String(s)); return p; }, { replace: true });
  const save = useAction();
  const mediaSave = useAction();

  useEffect(() => {
    app.get('/properties/meta').then((r) => setMeta(r.data)).catch((e) => setLoadError(e.message));
  }, []);
  useEffect(() => {
    if (isNew) {
      setListing(null);
      setV({ ...EMPTY, organizationId: ['agency', 'developer'].includes(account.activeRole) ? account.organizations?.[0]?.id || '' : '' });
      setMedia([]);
      return;
    }
    app
      .get(`/properties/${id}`)
      .then((r) => {
        setListing(r.data);
        setV(fromListing(r.data));
        setMedia([
          ...r.data.images.map((m) => ({ ...m, kind: 'image' })),
          ...r.data.floorPlans.map((m) => ({ ...m, kind: 'floor_plan' })),
          ...r.data.documents.map((m) => ({ ...m, kind: 'document' })),
        ]);
      })
      .catch((e) => setLoadError(e.message));
  }, [id, isNew, account]);

  const readOnly = listing && (!listing.canEdit || listing.state === 'in_review' || listing.state === 'sold');
  const set = (k) => (val) => setV((s) => ({ ...s, [k]: val }));
  const types = meta?.types?.[v.category] || [];
  useEffect(() => {
    if (types.length && !types.includes(v.type)) setV((s) => ({ ...s, type: types[0] }));
  }, [v.category, types, v.type]);

  const err = (k) => save.fields[k];

  async function persist(nextStep) {
    setNotice('');
    const res = await save.run(async () => {
      if (isNew) {
        const r = await app.post('/properties', { ...toPayload(v), organizationId: v.organizationId || null });
        navigate(`/properties/${r.data.id}?step=${nextStep}`, { replace: true });
        return r;
      }
      const r = await app.put(`/properties/${id}`, toPayload(v));
      setListing((l) => ({ ...l, ...r.data }));
      if (r.wentBackToDraft) setNotice('Your changes were saved. The listing is hidden until you submit it and it is approved again.');
      return r;
    });
    if (res && !isNew) setStep(nextStep);
  }

  async function saveMedia(items) {
    setMedia(items);
    const r = await mediaSave.run(() => app.put(`/properties/${id}/media`, { items: items.map(({ kind, url, caption }) => ({ kind, url, caption })) }));
    if (r?.wentBackToDraft) setNotice('Photos updated. The listing is hidden until you submit it and it is approved again.');
    if (r) setListing((l) => ({ ...l, ...r.data }));
  }

  async function submit() {
    setMissing([]);
    const r = await save.run(async () => {
      try {
        return await app.post(`/properties/${id}/submit`);
      } catch (e) {
        if (e.payload?.missing) setMissing(e.payload.missing);
        throw e;
      }
    });
    if (r) setListing((l) => ({ ...l, ...r.data }));
  }

  const images = media.filter((m) => m.kind === 'image');
  const plans = media.filter((m) => m.kind === 'floor_plan');
  const docs = media.filter((m) => m.kind === 'document');
  const replaceKind = (kind, list, localOnly) => {
    const next = [...media.filter((m) => m.kind !== kind), ...list.map((m) => ({ ...m, kind }))];
    const ordered = ['image', 'floor_plan', 'document'].flatMap((k) => next.filter((m) => m.kind === k));
    if (localOnly) setMedia(ordered);
    else saveMedia(ordered);
  };

  const companies = useMemo(() => account.organizations || [], [account]);

  if (loadError) return <ErrorBox error={loadError} />;
  if (!meta || (!isNew && !listing)) return <Loading />;

  const isLand = v.category === 'land';
  const isRent = v.purpose === 'rent';
  const st = listing ? STATE[listing.state] : null;

  return (
    <div>
      <Link to="/properties" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary"><ArrowLeft className="h-4 w-4" /> My properties</Link>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">{isNew ? 'Post a property' : listing.title}</h1>
        {st && <Badge tone={st.tone}>{st.label}</Badge>}
        {listing?.state === 'live' && (
          <a href={publicUrl(listing)} target="_blank" rel="noreferrer" className="btn-ghost text-sm"><ExternalLink className="h-4 w-4" /> View on website</a>
        )}
      </div>

      <div className="mb-5 space-y-3">
        {listing?.state === 'in_review' && <Alert tone="info">Our team is reviewing this listing. You can edit it again once the review is done (usually within one working day).</Alert>}
        {['changes_requested', 'rejected'].includes(listing?.state) && listing.moderationNote && (
          <Alert tone="warning"><strong>Reviewer note:</strong> {listing.moderationNote}</Alert>
        )}
        {listing && !listing.canEdit && <Alert tone="info">Only the listing owner or a company manager can change this listing.</Alert>}
        {notice && <Alert tone="success">{notice}</Alert>}
      </div>

      <Stepper step={step} setStep={setStep} canJump={!isNew} />

      <Card>
        <fieldset disabled={readOnly || save.busy} className="space-y-5">
          {step === 0 && (
            <>
              <Field label="I want to"><Chips options={['sale', 'rent']} value={v.purpose} onChange={set('purpose')} labels={{ sale: 'Sell', rent: 'Rent out' }} /></Field>
              <Field label="Property category"><Chips options={meta.categories} value={v.category} onChange={set('category')} labels={{ residential: 'Residential', commercial: 'Commercial', land: 'Plot / Land' }} /></Field>
              <Field label="Property type"><Chips options={types} value={v.type} onChange={set('type')} /></Field>
              <Field id="title" label="Listing title" error={err('title')} hint="Example: 2 BHK flat with park view in Baner, Pune">
                <TextInput id="title" value={v.title} maxLength={150} onChange={(e) => set('title')(e.target.value)} error={err('title')} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="region" label="Website">
                  <Select id="region" value={v.region} onChange={set('region')} options={[{ value: 'India', label: 'India (homiqueguide.com)' }, { value: 'UK', label: 'United Kingdom' }, { value: 'US', label: 'United States' }]} />
                </Field>
                {isNew && companies.length > 0 && (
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
                <Field id="city" label="City" error={err('city')}><TextInput id="city" value={v.city} onChange={(e) => set('city')(e.target.value)} /></Field>
                <Field id="locality" label="Locality / area" error={err('locality')}><TextInput id="locality" value={v.locality} onChange={(e) => set('locality')(e.target.value)} /></Field>
              </div>
              <Field id="address" label="Full address" hint="Not shown on the website. Used for site visits and verification.">
                <TextArea id="address" value={v.address} onChange={(e) => set('address')(e.target.value)} className="min-h-[72px]" maxLength={300} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field id="pincode" label="PIN code" error={err('pincode')}><TextInput id="pincode" value={v.pincode} onChange={(e) => set('pincode')(e.target.value)} error={err('pincode')} inputMode="numeric" /></Field>
                <NumberInput id="lat" label="Latitude (optional)" value={v.latitude} onChange={set('latitude')} error={err('latitude')} step="any" min="-90" />
                <NumberInput id="lng" label="Longitude (optional)" value={v.longitude} onChange={set('longitude')} error={err('longitude')} step="any" min="-180" />
              </div>
              <button
                type="button"
                className="btn-outline"
                onClick={() =>
                  navigator.geolocation?.getCurrentPosition(
                    (pos) => setV((s) => ({ ...s, latitude: pos.coords.latitude.toFixed(6), longitude: pos.coords.longitude.toFixed(6) })),
                    () => save.setError('Location permission was denied. You can type the coordinates instead.')
                  )
                }
              >
                <LocateFixed className="h-4 w-4" /> Use my current location
              </button>
              {v.latitude && v.longitude && (
                <a className="ml-2 inline-flex items-center gap-1 text-sm font-medium text-primary" href={`https://www.openstreetmap.org/?mlat=${v.latitude}&mlon=${v.longitude}#map=17/${v.latitude}/${v.longitude}`} target="_blank" rel="noreferrer">
                  <MapPin className="h-4 w-4" /> Check on map
                </a>
              )}
            </>
          )}

          {step === 2 && (
            <>
              {v.category === 'residential' && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <NumberInput id="bhk" label="BHK" value={v.bhk} onChange={set('bhk')} error={err('bhk')} max="20" />
                  <NumberInput id="bath" label="Bathrooms" value={v.bathrooms} onChange={set('bathrooms')} error={err('bathrooms')} max="20" />
                  <NumberInput id="balc" label="Balconies" value={v.balconies} onChange={set('balconies')} error={err('balconies')} max="20" />
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-4">
                {isLand ? (
                  <NumberInput id="plot" label="Plot area" value={v.plotArea} onChange={set('plotArea')} error={err('plotArea')} />
                ) : (
                  <>
                    <NumberInput id="carpet" label="Carpet area" value={v.carpetArea} onChange={set('carpetArea')} error={err('carpetArea')} />
                    <NumberInput id="super" label="Super built-up area" value={v.superArea} onChange={set('superArea')} error={err('superArea')} />
                  </>
                )}
                <Field id="unit" label="Area unit">
                  <Select id="unit" value={v.areaUnit} onChange={set('areaUnit')} options={[{ value: 'sqft', label: 'sq ft' }, { value: 'sqm', label: 'sq m' }, { value: 'sqyd', label: 'sq yd' }, { value: 'acre', label: 'acre' }]} />
                </Field>
              </div>
              {!isLand && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <NumberInput id="floor" label="Floor" value={v.floorNo} onChange={set('floorNo')} error={err('floorNo')} min="-3" />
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
                  <Field id="poss" label="Possession">
                    <Select id="poss" value={v.possession} onChange={set('possession')} options={[{ value: '', label: 'Not specified' }, { value: 'ready', label: 'Ready to move' }, { value: 'under_construction', label: 'Under construction' }]} />
                  </Field>
                  <Field id="age" label="Property age">
                    <Select id="age" value={v.propertyAge} onChange={set('propertyAge')} options={[{ value: '', label: 'Not specified' }, { value: 'new', label: 'New' }, { value: '0-1', label: 'Under 1 year' }, { value: '1-5', label: '1–5 years' }, { value: '5-10', label: '5–10 years' }, { value: '10+', label: '10+ years' }]} />
                  </Field>
                </div>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberInput id="price" label={isRent ? 'Monthly rent (₹)' : 'Expected price (₹)'} value={v.price} onChange={set('price')} error={err('price')} />
                <div className="flex items-end pb-1 text-sm text-muted">{v.price ? <span>Shown as <strong className="text-heading">{inr(v.price)}</strong>{isRent ? ' / month' : ''}</span> : null}</div>
              </div>
              <Checkbox id="neg" checked={Boolean(v.priceNegotiable)} onChange={set('priceNegotiable')}>Price is negotiable</Checkbox>
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberInput id="maint" label="Maintenance per month (₹, optional)" value={v.maintenance} onChange={set('maintenance')} error={err('maintenance')} />
                {isRent && <NumberInput id="dep" label="Security deposit (₹)" value={v.deposit} onChange={set('deposit')} error={err('deposit')} />}
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <Field label="Amenities">
                <div className="flex flex-wrap gap-2">
                  {AMENITIES.map((a) => {
                    const on = v.amenities.includes(a);
                    return (
                      <button type="button" key={a} aria-pressed={on} onClick={() => set('amenities')(on ? v.amenities.filter((x) => x !== a) : [...v.amenities, a])}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium transition ${on ? 'bg-primary text-white' : 'bg-white text-body ring-1 ring-slate-200 hover:ring-primary/40'}`}>
                        {on && <Check className="h-3.5 w-3.5" />} {a}
                      </button>
                    );
                  })}
                </div>
              </Field>
              <Field id="desc" label="Description" error={err('description')} hint={`${v.description.length} / 5000. Describe the layout, light, nearby schools, transport and what makes it special.`}>
                <TextArea id="desc" value={v.description} onChange={(e) => set('description')(e.target.value)} className="min-h-[160px]" maxLength={5000} />
              </Field>
            </>
          )}

          {step === 5 && (
            <>
              {isNew ? null : (
                <>
                  {mediaSave.error && <Alert>{mediaSave.error}</Alert>}
                  <div>
                    <h3 className="mb-2 font-semibold text-heading">Photos <span className="font-normal text-muted">({images.length}/30)</span></h3>
                    {images.length > 0 && <div className="mb-3"><MediaList items={images} onChange={(list, local) => replaceKind('image', list, local)} disabled={readOnly} /></div>}
                    <Uploader label="Add photos" hint="JPG, PNG or WebP up to 15 MB. The first photo is the cover." accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={readOnly || images.length >= 30}
                      onUploaded={(files) => replaceKind('image', [...images, ...files.filter((f) => f.kind === 'image').map((f) => ({ url: f.url, caption: '' }))])} />
                  </div>
                  <div>
                    <h3 className="mb-2 font-semibold text-heading">Floor plans</h3>
                    {plans.length > 0 && <div className="mb-3"><MediaList items={plans} onChange={(list, local) => replaceKind('floor_plan', list, local)} disabled={readOnly} /></div>}
                    <Uploader label="Add floor plan" hint="Image or PDF" accept="image/*,application/pdf" multiple disabled={readOnly}
                      onUploaded={(files) => replaceKind('floor_plan', [...plans, ...files.map((f) => ({ url: f.url, caption: '' }))])} />
                  </div>
                  <div>
                    <h3 className="mb-1 font-semibold text-heading">Documents</h3>
                    <p className="mb-2 text-[13px] text-muted">Brochure, sale deed or RERA certificate. Only you and our review team see these.</p>
                    {docs.length > 0 && <div className="mb-3"><MediaList items={docs} onChange={(list, local) => replaceKind('document', list, local)} disabled={readOnly} /></div>}
                    <Uploader label="Add document" hint="PDF up to 10 MB" accept="application/pdf,image/*" multiple disabled={readOnly}
                      onUploaded={(files) => replaceKind('document', [...docs, ...files.map((f) => ({ url: f.url, caption: '' }))])} />
                  </div>
                  <Field id="video" label="Video tour link (optional)" error={err('videoUrl')} hint="YouTube or Vimeo link">
                    <TextInput id="video" value={v.videoUrl} onChange={(e) => set('videoUrl')(e.target.value)} placeholder="https://youtu.be/…" error={err('videoUrl')} />
                  </Field>
                </>
              )}
            </>
          )}

          {step === 6 && listing && (
            <div className="space-y-5">
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="h-40 w-full shrink-0 overflow-hidden rounded-2xl bg-slate-100 sm:w-60">
                  {listing.coverUrl && <img src={fileUrl(listing.coverUrl)} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0">
                  <p className="text-xl font-bold text-heading">{listing.title}</p>
                  <p className="mt-1 text-sm text-muted">{[listing.locality, listing.city].filter(Boolean).join(', ')}</p>
                  <p className="mt-2 text-lg font-extrabold text-primary">{listing.price ? inr(listing.price) : 'No price'}{listing.purpose === 'rent' ? ' / month' : ''}</p>
                  <p className="mt-1 text-sm text-body">
                    {[listing.bhk != null && `${listing.bhk} BHK`, listing.type, listing.carpetArea && `${listing.carpetArea} ${listing.areaUnit} carpet`, `${listing.images.length} photos`].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </div>
              {missing.length > 0 && (
                <Alert>
                  Before you submit, add: <ul className="mt-1 list-disc pl-5">{missing.map((m) => <li key={m}>{m}</li>)}</ul>
                </Alert>
              )}
              {['draft', 'changes_requested', 'rejected'].includes(listing.state) && listing.canEdit ? (
                <div className="rounded-2xl bg-primary-light/60 p-4">
                  <p className="flex items-start gap-2 text-sm text-primary-deep"><Info className="mt-0.5 h-4 w-4 shrink-0" /> Our team checks every listing for correct details and real photos before it appears on the website. You will get a notification with the result.</p>
                  <button type="button" className="btn-primary mt-3" onClick={submit} disabled={save.busy}>{save.busy ? <Spinner /> : <Send className="h-4 w-4" />} Submit for review</button>
                </div>
              ) : null}
              {listing.history?.length > 0 && (
                <div>
                  <h3 className="mb-2 font-semibold text-heading">Review history</h3>
                  <ul className="space-y-2 text-sm">
                    {listing.history.map((h, i) => (
                      <li key={i} className="flex gap-3"><span className="w-36 shrink-0 text-muted">{fmtDateTime(h.created_at)}</span><span className="capitalize text-heading">{h.action.replace('_', ' ')}</span>{h.note && <span className="text-body">— {h.note}</span>}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </fieldset>

        {save.error && <div className="mt-5"><Alert>{save.error}</Alert></div>}

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5">
          <button type="button" className="btn-outline" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft className="h-4 w-4" /> Back</button>
          {step < STEPS.length - 1 && (
            readOnly ? (
              <button type="button" className="btn-outline" onClick={() => setStep(step + 1)}>Next <ArrowRight className="h-4 w-4" /></button>
            ) : step === 5 ? (
              <button type="button" className="btn-primary" onClick={() => persist(6)} disabled={save.busy || mediaSave.busy}>
                {save.busy || mediaSave.busy ? <Spinner /> : null} Save and review <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button type="button" className="btn-primary" onClick={() => persist(step + 1)} disabled={save.busy}>
                {save.busy ? <Spinner /> : null} {isNew ? 'Save draft and continue' : 'Save and continue'} <ArrowRight className="h-4 w-4" />
              </button>
            )
          )}
        </div>
      </Card>
    </div>
  );
}
