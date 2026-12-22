// One listing's trust score, tips, visit times, papers and featured place.
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarPlus, FileCheck2, Lightbulb, ShieldCheck, Sparkles, Trash2, RefreshCw, FileText } from 'lucide-react';
import { app, uploadFile } from '../../lib/api';
import { fmtDateTime, inr } from '../../lib/format';
import { PageHeader, Card, Badge, Loading, useLoad, ErrorBox, useAction, Select } from '../../components/kit';
import { Alert, Field, Spinner } from '../../components/ui';

const PRICE = { low: ['green', 'Below the area rate'], fair: ['green', 'Near the area rate'], high: ['amber', 'Above the area rate'] };
const HOURS = [10, 11, 12, 14, 15, 16, 17, 18];
const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function Slots({ id }) {
  const { data, reload } = useLoad(() => app.get(`/properties/${id}/slots`).then((r) => r.data), [id]);
  const [day, setDay] = useState(() => dayKey(new Date(Date.now() + 864e5)));
  const [hours, setHours] = useState([]);
  const a = useAction();
  const add = async () => {
    const times = hours.map((h) => new Date(`${day}T${String(h).padStart(2, '0')}:00`).toISOString());
    if (await a.run(() => app.post(`/properties/${id}/slots`, { times }))) { setHours([]); reload(); }
  };
  const remove = async (s) => { if (await a.run(() => app.del(`/properties/${id}/slots/${s}`))) reload(); };
  return (
    <Card title="Visit times" subtitle="Buyers book one of these times on your listing page. Each time can be booked once.">
      {a.error && <div className="mb-3"><Alert>{a.error}</Alert></div>}
      <div className="flex flex-wrap items-end gap-3">
        <Field id="day" label="Day"><input id="day" type="date" className="input" value={day} min={dayKey(new Date())} max={dayKey(new Date(Date.now() + 59 * 864e5))} onChange={(e) => setDay(e.target.value)} /></Field>
        <div className="flex flex-wrap gap-1.5">{HOURS.map((h) => <button type="button" key={h} aria-pressed={hours.includes(h)} onClick={() => setHours((s) => (s.includes(h) ? s.filter((x) => x !== h) : [...s, h]))} className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${hours.includes(h) ? 'bg-primary text-white ring-primary' : 'ring-slate-200'}`}>{h > 12 ? h - 12 : h} {h >= 12 ? 'PM' : 'AM'}</button>)}</div>
        <button className="btn-primary" disabled={a.busy || !hours.length || !day} onClick={add}><CalendarPlus className="h-4 w-4" /> Add</button>
      </div>
      <ul className="mt-4 flex flex-wrap gap-2">
        {data?.map((s) => <li key={s.id} className="flex items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-1.5 text-sm ring-1 ring-slate-200">{fmtDateTime(s.startsAt)} {s.booked ? <Badge tone="green">Booked</Badge> : <button aria-label={`Remove ${fmtDateTime(s.startsAt)}`} className="text-danger" onClick={() => remove(s.id)}><Trash2 className="h-3.5 w-3.5" /></button>}</li>)}
        {data && !data.length && <li className="text-sm text-muted">No times yet.</li>}
      </ul>
    </Card>
  );
}

function Papers({ id }) {
  const [kind, setKind] = useState('Property tax bill');
  const [file, setFile] = useState(null);
  const [ok, setOk] = useState(false);
  const [done, setDone] = useState(false);
  const a = useAction();
  const send = async () => {
    const r = await a.run(async () => {
      const up = await uploadFile(file);
      return app.post(`/properties/${id}/verify-document`, { documentUrl: up.url, kind, noAadhaar: ok });
    });
    if (r) setDone(true);
  };
  return (
    <Card title="Verify this property" subtitle="A checked paper raises the trust score. Only our team sees the file.">
      {done ? <Alert tone="success">Sent. Our team will check it and notify you.</Alert> : (
        <div className="space-y-3">
          {a.error && <Alert>{a.error}</Alert>}
          <Field id="dk" label="Paper"><Select id="dk" value={kind} onChange={setKind} options={['Property tax bill', 'Electricity bill', 'Sale deed (first page)', '7/12 extract', 'Society letter', 'Authority letter from the owner']} /></Field>
          <input type="file" aria-label="File" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files[0] || null)} className="block w-full text-sm" />
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#6633EC]" checked={ok} onChange={(e) => setOk(e.target.checked)} /> No Aadhaar number is visible in this file. I covered it if it was there.</label>
          <button className="btn-primary" disabled={!file || !ok || a.busy} onClick={send}>{a.busy ? <Spinner /> : <FileCheck2 className="h-4 w-4" />} Send for checking</button>
        </div>
      )}
    </Card>
  );
}

function Brochure({ id, parts, reload }) {
  const a = useAction();
  const pick = async (f) => { if (f && (await a.run(async () => app.put(`/properties/${id}/brochure`, { url: (await uploadFile(f)).url })))) reload(); };
  return (
    <Card title="Brochure questions" subtitle="Upload the project PDF. Buyers can ask about it on your page and get an answer with the page number.">
      {a.error && <div className="mb-3"><Alert>{a.error}</Alert></div>}
      <p className="mb-3 text-sm">{parts ? `Ready: ${parts} parts read.` : 'No brochure yet.'}</p>
      <label className="btn-outline cursor-pointer">{a.busy ? <Spinner /> : <FileText className="h-4 w-4" />} {parts ? 'Replace PDF' : 'Upload PDF'}<input type="file" accept="application/pdf" className="sr-only" disabled={a.busy} onChange={(e) => pick(e.target.files[0])} /></label>
      {parts > 0 && <button className="btn-ghost ml-2 text-danger" onClick={async () => { if (await a.run(() => app.del(`/properties/${id}/brochure`))) reload(); }}>Remove</button>}
    </Card>
  );
}

export default function ListingTools() {
  const { id } = useParams();
  const { data, error, loading, reload } = useLoad(() => Promise.all([app.get(`/properties/${id}`), app.get(`/properties/${id}/insights`)]).then(([p, i]) => ({ p: p.data, ...i.data })), [id]);
  const a = useAction();
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const { p, trust, price, tips, flags } = data;
  const act = async (fn) => { if (await a.run(fn)) reload(); };
  return (
    <div className="space-y-5">
      <PageHeader back={<Link to="/properties" className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary"><ArrowLeft className="h-4 w-4" /> My properties</Link>} title="Trust, tips and visits" subtitle={p.title}
        actions={p.state === 'live' && <button className="btn-outline" disabled={a.busy} onClick={() => act(() => app.post(`/properties/${id}/still-available`))}><RefreshCw className="h-4 w-4" /> Still available</button>} />
      {a.error && <Alert>{a.error}</Alert>}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title={<span className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" /> Trust score {trust.score}/100</span>} subtitle="Buyers see this score and these reasons.">
          <div className="h-2.5 rounded-full bg-slate-100"><div className="h-2.5 rounded-full bg-gradient-to-r from-brand-purple to-brand-indigo" style={{ width: `${trust.score}%` }} /></div>
          <ul className="mt-4 space-y-2 text-sm">{trust.reasons.map((r) => <li key={r.text} className="flex justify-between gap-3"><span>{r.text}</span><strong className="text-success">+{r.points}</strong></li>)}</ul>
          {flags.length > 0 && <div className="mt-4 space-y-1 rounded-xl bg-warning/10 p-3 text-sm text-[#8A5A12]">{flags.map((f) => <p key={f.code}>{f.text}</p>)}</div>}
        </Card>
        <Card title={<span className="flex items-center gap-2"><Lightbulb className="h-5 w-5 text-warning" /> Tips for this listing</span>}>
          {tips.length ? <ul className="list-disc space-y-2 pl-5 text-sm">{tips.map((t) => <li key={t}>{t}</li>)}</ul> : <p className="text-sm text-muted">This listing looks complete.</p>}
          <p className="mt-4 border-t border-slate-100 pt-3 text-sm">{price.enough ? <><Badge tone={PRICE[price.label][0]}>{PRICE[price.label][1]}</Badge> Yours: {inr(price.perSqft)}/sq ft. {price.place}: {inr(price.medianSqft)}/sq ft from {price.samples} live listings.</> : 'Price comparison starts when this area has 5 live listings.'}</p>
        </Card>
        <Slots id={id} />
        <Papers id={id} />
        <Card title={<span className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" /> Featured place</span>} subtitle="Featured listings show first, with a “Featured” label.">
          {data.featured ? <div className="flex flex-wrap items-center gap-3 text-sm"><Badge tone="green">Featured until {fmtDateTime(data.featuredUntil)}</Badge><button className="btn-ghost text-danger" disabled={a.busy} onClick={() => act(() => app.post(`/properties/${id}/feature`, { on: false }))}>Stop</button></div>
            : <div className="flex flex-wrap gap-2"><button className="btn-primary" disabled={a.busy || p.state !== 'live'} onClick={() => act(() => app.post(`/properties/${id}/feature`))}>Make featured</button><Link to="/packages" className="btn-outline">See packages</Link></div>}
        </Card>
        {p.purpose === 'project' && <Brochure id={id} parts={data.brochureParts} reload={reload} />}
      </div>
    </div>
  );
}
