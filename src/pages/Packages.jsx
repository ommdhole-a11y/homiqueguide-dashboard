import { useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { app, SITE_URL } from '../lib/api';
import { fmtDate } from '../lib/format';
import { PageHeader, Card, Badge, Loading, useLoad, ErrorBox, Modal, useAction } from '../components/kit';
import { Alert, Field, TextInput, Spinner } from '../components/ui';

const TONE = { active: 'green', pending: 'amber', rejected: 'red', refund_due: 'amber', refunded: 'blue', expired: 'gray' };
const LABEL = { pending: 'Payment being checked', refund_due: 'Refund due' };
const rupees = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

export default function Packages() {
  const { data, error, loading, reload } = useLoad(() => app.get('/packages').then((r) => r.data), []);
  const [plan, setPlan] = useState(null);
  const [utr, setUtr] = useState('');
  const a = useAction();
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const upi = data.upi && plan ? `upi://pay?${new URLSearchParams({ pa: data.upi.id, pn: data.upi.name, am: String(plan.price), cu: 'INR', tn: plan.name })}` : '';
  // Lets us offer help on WhatsApp when it is not finished (only if they turned updates on).
  const opened = (p) => app.post(`/packages/${p.code}/open`).catch(() => {});
  const pay = async () => {
    if (await a.run(() => app.post(`/packages/${plan.code}/pay`, { utr }))) { setPlan(null); setUtr(''); reload(); }
  };
  return (
    <div className="space-y-6">
      <PageHeader title="Packages" subtitle="Posting a property is free. A package only gives your listing more reach." />
      {data.subscriptions.length > 0 && (
        <Card title="Your packages" subtitle={`Featured places used: ${data.featured.used} of ${data.featured.allowed}`} padded={false}>
          <ul className="divide-y divide-slate-100">
            {data.subscriptions.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5 text-sm">
                <div className="min-w-0 flex-1"><p className="font-semibold text-heading">{s.name}</p><p className="text-xs text-muted">{s.endsAt ? `Until ${fmtDate(s.endsAt)}` : ''}{s.target ? ` · ${s.visits} of ${s.target} visits done` : ''}{s.note ? ` · ${s.note}` : ''}</p></div>
                <span className="font-semibold">{rupees(s.amount)}</span>
                <Badge tone={TONE[s.status]}>{LABEL[s.status] || s.status}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.plans.map((p) => (
          <section key={p.code} className="card flex flex-col p-5">
            <h2 className="flex items-center gap-2 text-lg font-bold text-heading"><Sparkles className="h-5 w-5 text-primary" /> {p.name}</h2>
            <p className="mt-1 text-sm text-muted">{p.description}</p>
            <p className="mt-3 text-2xl font-extrabold text-heading">{p.price == null ? 'Contact us' : p.price === 0 ? 'Free' : rupees(p.price)}{p.price > 0 && <span className="text-sm font-medium text-muted"> / {p.durationDays} days</span>}</p>
            <ul className="mt-4 flex-1 space-y-2 text-sm">{p.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {f}</li>)}</ul>
            {p.refundPolicy && <p className="mt-3 text-xs text-muted">Refund: {p.refundPolicy}</p>}
            {p.price == null ? <a href={`${SITE_URL}/contact-us`} onClick={() => opened(p)} className="btn-outline mt-5">Contact us</a> : p.price > 0 ? <button className="btn-primary mt-5" onClick={() => { a.setError(''); setPlan(p); opened(p); }}>Choose</button> : null}
          </section>
        ))}
      </div>
      <Modal open={Boolean(plan)} onClose={() => setPlan(null)} title={plan?.name || ''} footer={data.upi && <><button className="btn-outline" onClick={() => setPlan(null)}>Cancel</button><button className="btn-primary" onClick={pay} disabled={a.busy || utr.trim().length < 10}>{a.busy && <Spinner />} Send for checking</button></>}>
        {plan && (data.upi ? (
          <div className="space-y-4 text-sm">
            {a.error && <Alert>{a.error}</Alert>}
            <p>1. Pay <strong>{rupees(plan.price)}</strong> from your UPI app to <strong className="select-all">{data.upi.id}</strong> ({data.upi.name}).</p>
            <a href={upi} className="btn-outline sm:hidden">Open UPI app</a>
            <Field id="utr" label="2. Type the UTR / reference number from your UPI app" error={a.fields.utr}><TextInput id="utr" value={utr} maxLength={22} onChange={(e) => setUtr(e.target.value)} error={a.fields.utr} /></Field>
            <p className="text-muted">Our team checks the payment with the bank, then your package starts. We never ask for your UPI PIN or OTP.</p>
          </div>
        ) : <p className="text-sm">Online payment details are not ready yet. Please <a className="font-semibold text-primary" href={`${SITE_URL}/contact-us`}>contact us</a>.</p>)}
      </Modal>
    </div>
  );
}
