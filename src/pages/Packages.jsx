import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ExternalLink, Receipt } from 'lucide-react';
import { app, SITE_URL } from '../lib/api';
import { fmtDate } from '../lib/format';
import { AUDIENCE_PAGE, PROMO_LABEL, SUB_LABEL, SUB_TONE, gstNote, perDay, rupees } from '../lib/billing';
import { PageHeader, Card, Badge, Loading, useLoad, ErrorBox, useAction } from '../components/kit';
import { Alert, Field, TextInput, Spinner } from '../components/ui';

// Lets us offer help on WhatsApp when it is not finished (only if they turned updates on).
const opened = (p) => app.post(`/packages/${p.code}/open`).catch(() => {});

export default function Packages() {
  const { data, error, loading, reload } = useLoad(() => app.get('/packages').then((r) => r.data), []);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  return (
    <div className="space-y-6">
      <PageHeader title="Packages" subtitle="Posting a property is free. A package adds leads, reach or tools." actions={<Link to="/orders" className="btn-outline"><Receipt className="h-4 w-4" /> Billing</Link>} />
      {data.subscriptions.length > 0 && (
        <Card title="Your packages" subtitle={data.featured.allowed ? `Featured places used: ${data.featured.used} of ${data.featured.allowed}` : undefined} padded={false}>
          <ul className="divide-y divide-slate-100">{data.subscriptions.map((s) => <Mine key={s.id} s={s} />)}</ul>
        </Card>
      )}
      {data.page && <PageCard page={data.page} onSaved={reload} />}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.plans.map((p) => (
          <section key={p.code} className={`card relative flex flex-col p-5 ${p.popular ? 'ring-2 ring-primary' : ''}`}>
            {p.popular && <Badge tone="purple" className="absolute right-4 top-4">Recommended</Badge>}
            <h2 className="pr-28 text-lg font-bold text-heading">{p.name}</h2>
            <p className="mt-1 text-sm text-muted">{p.description}</p>
            <p className="mt-3 text-2xl font-extrabold text-heading">{p.price == null ? 'On request' : p.price === 0 ? 'Free' : rupees(p.price)}</p>
            {p.price > 0 && <p className="text-sm text-muted">{p.durationDays} days · {gstNote(p)}{perDay(p)}</p>}
            {p.leads && <p className="mt-3 rounded-xl bg-primary-light px-3 py-2 text-sm font-semibold text-primary-deep">{p.leads} leads</p>}
            <ul className="mt-4 flex-1 space-y-2 text-sm">{p.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {f}</li>)}</ul>
            {p.price === 0 ? null : p.canBuy ? <Link to={`/checkout?plan=${p.code}`} onClick={() => opened(p)} className="btn-primary mt-5">Buy now</Link>
              : <a href={`${SITE_URL}/packages/${AUDIENCE_PAGE[p.audience]}#talk`} onClick={() => opened(p)} className="btn-outline mt-5">{p.price == null ? 'Get a quote' : 'Ask for a call'}</a>}
          </section>
        ))}
      </div>
    </div>
  );
}

function Mine({ s }) {
  const goal = s.leads?.max || s.leads?.min;
  return (
    <li className="px-5 py-4 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-heading">{s.name}</p>
          <p className="text-xs text-muted">{[s.propertyTitle, s.status === 'waiting' ? (s.propertyId ? 'Starts when the listing is live' : 'Starts after your current package') : s.endsAt && `${s.status === 'active' ? 'Until' : 'Ended'} ${fmtDate(s.endsAt)}`, s.target && `${s.visits} of ${s.target} visits done`, s.note].filter(Boolean).join(' · ')}</p>
        </div>
        {s.orderId ? <Link to={`/orders/${s.orderId}`} className="font-semibold text-primary hover:underline">{rupees(s.amount)}</Link> : <span className="font-semibold">{rupees(s.amount)}</span>}
        <Badge tone={SUB_TONE[s.status]}>{SUB_LABEL[s.status]}</Badge>
      </div>
      {s.leads && s.status !== 'waiting' && (
        <div className="mt-3 max-w-md">
          <p className="mb-1 flex justify-between text-xs"><span>Leads delivered</span><b className="text-heading">{s.leads.delivered} of {s.leads.max ? `${s.leads.min}–${s.leads.max}` : `${s.leads.min}+`}</b></p>
          <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-primary" style={{ width: `${Math.min(100, (s.leads.delivered / goal) * 100)}%` }} /></div>
        </div>
      )}
      {s.promotions.length > 0 && <p className="mt-2 flex flex-wrap gap-1.5">{s.promotions.map((m) => <Badge key={m.type} tone={m.status === 'active' ? 'green' : 'gray'}>{PROMO_LABEL[m.type]}: {m.status}</Badge>)}</p>}
    </li>
  );
}

function PageCard({ page, onSaved }) {
  const a = useAction();
  const [slug, setSlug] = useState(page.slug);
  const [on, setOn] = useState(page.slug ? page.on : true);
  const url = `${SITE_URL}/dealers/`;
  const save = async (e) => {
    e.preventDefault();
    if (await a.run(() => app.put('/landing-page', { slug, on }))) onSaved();
  };
  return (
    <Card title="Your page" subtitle="Your name and all your live listings on one link." actions={page.on && page.slug && <a href={`${url}${page.slug}`} target="_blank" rel="noreferrer" className="btn-ghost text-sm"><ExternalLink className="h-4 w-4" /> Open</a>}>
      <form onSubmit={save} className="space-y-3">
        {a.error && !a.fields.slug && <Alert>{a.error}</Alert>}
        <Field id="slug" label="Address" error={a.fields.slug} hint={`${url}${slug || 'your-name'}`}><TextInput id="slug" value={slug} maxLength={50} placeholder="your-name" onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-'))} error={a.fields.slug} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} className="h-4 w-4 accent-primary" /> Show my page on the website</label>
        <button className="btn-primary" disabled={a.busy || slug.length < 3}>{a.busy && <Spinner />} Save</button>
      </form>
    </Card>
  );
}
