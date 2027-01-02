import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, Lock } from 'lucide-react';
import { app, SITE_URL } from '../../lib/api';
import { fmtDate } from '../../lib/format';
import { AUDIENCE_PAGE, rupees } from '../../lib/billing';
import { payWithRazorpay } from '../../lib/pay';
import { STATES } from '../../listing-form/options';
import { useAuth } from '../../context/AuthContext';
import { PageHeader, Card, Loading, ErrorBox, Select, useAction, useLoad } from '../../components/kit';
import { Alert, Field, TextInput, Spinner } from '../../components/ui';

export default function Checkout() {
  const [params] = useSearchParams();
  const plan = params.get('plan') || '';
  const [coupon, setCoupon] = useState('');
  const { data, error, loading, reload } = useLoad(() => app.get('/checkout', { plan, coupon }).then((r) => r.data), [plan, coupon]);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const back = <Link to="/packages" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary"><ArrowLeft className="h-4 w-4" /> Packages</Link>;
  if (!data.canBuy) return (
    <div>{back}<Card title={data.plan.name}><p className="text-sm">{data.plan.price == null ? 'This package is made to order. Tell us about your project and we will send a written quote.' : 'Online payment for this package is not open yet. Leave your number and our team will call you.'}</p><a href={`${SITE_URL}/packages/${AUDIENCE_PAGE[data.plan.audience]}#talk`} className="btn-primary mt-4">{data.plan.price == null ? 'Get a quote' : 'Ask for a call'}</a></Card></div>
  );
  return <div>{back}<Form key={plan} data={data} busyPrice={loading} coupon={coupon} setCoupon={setCoupon} wanted={params.get('property') || ''} /></div>;
}

function Form({ data, busyPrice, coupon, setCoupon, wanted }) {
  const { plan, quote: q, providers, leadRules, properties, running } = data;
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const a = useAction();
  const [b, setB] = useState({ ...data.billing, whatsapp: data.whatsappReceipt && data.billing.whatsapp !== false });
  const [propertyId, setPropertyId] = useState(properties?.some((p) => p.id === wanted) ? wanted : properties?.length === 1 ? properties[0].id : '');
  const [provider, setProvider] = useState(providers[0]?.key || '');
  const [accept, setAccept] = useState(false);
  const [code, setCode] = useState(coupon);
  const on = (k) => (e) => setB({ ...b, [k]: e?.target ? e.target.value : e });
  const again = running.find((r) => (properties ? r.propertyId === propertyId : true));
  const property = properties?.find((p) => p.id === propertyId);

  async function pay(e) {
    e.preventDefault();
    const r = await a.run(async () => {
      const { data: d } = await app.post('/orders', { plan: plan.code, propertyId: propertyId || undefined, billing: b, coupon: q.coupon || undefined, provider, accept });
      // From here the order exists: any problem is shown on its own page.
      let error = '';
      if (d.client && d.order.provider === 'razorpay') try { await payWithRazorpay(d.order, d.client); } catch (x) { error = x.message; }
      return { id: d.order.id, error };
    });
    if (!r) { document.querySelector('[aria-invalid="true"]')?.focus(); return; }
    refresh();
    navigate(`/orders/${r.id}`, { state: { error: r.error } });
  }
  const f = a.fields;
  const text = (k, label, props = {}) => <Field id={k} label={label} error={f[k]}><TextInput id={k} value={b[k] || ''} onChange={on(k)} error={f[k]} {...props} /></Field>;
  return (
    <form onSubmit={pay} noValidate>
      <PageHeader title="Your order" subtitle="Check the details, then pay." />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          {a.error && <Alert>{a.error}</Alert>}
          {properties && (
            <Card title="Which property?" subtitle="The package belongs to this one listing.">
              {properties.length ? <Field id="propertyId" error={f.propertyId}><Select id="propertyId" aria-label="Property" value={propertyId} onChange={setPropertyId} error={f.propertyId} options={[{ value: '', label: 'Choose a property' }, ...properties.map((p) => ({ value: p.id, label: `${p.title || 'Untitled listing'}${p.city ? `, ${p.city}` : ''}` }))]} /></Field>
                : <p className="text-sm">You have no listing to promote yet. <Link to="/properties/new" className="font-semibold text-primary underline">Post a property free</Link></p>}
              {property && property.status !== 'Active' && <p className="mt-3 text-sm text-body">This listing is not live yet. Your {plan.durationDays} days start when it goes live.</p>}
            </Card>
          )}
          {again && <Alert tone="info">You already have this package{again.endsAt ? ` until ${fmtDate(again.endsAt)}` : ''}. A new one starts after it.</Alert>}
          <Card title="Billing details" subtitle="Printed on your receipt.">
            <div className="grid gap-4 sm:grid-cols-2">
              {text('name', 'Full name', { autoComplete: 'name' })}
              {text('businessName', 'Business name (optional)', { autoComplete: 'organization' })}
              {text('email', 'Email', { type: 'email', autoComplete: 'email' })}
              {text('phone', 'Mobile number', { type: 'tel', autoComplete: 'tel' })}
              <div className="sm:col-span-2">{text('address', 'Address', { autoComplete: 'street-address' })}</div>
              {text('city', 'City', { autoComplete: 'address-level2' })}
              <Field id="state" label="State" error={f.state}><Select id="state" value={b.state} onChange={on('state')} error={f.state} options={[{ value: '', label: 'Choose' }, ...STATES]} /></Field>
              {text('postalCode', 'PIN code', { inputMode: 'numeric', maxLength: 6, autoComplete: 'postal-code' })}
              {text('gstin', 'Your GSTIN (optional)', { maxLength: 15 })}
            </div>
            <p className="mt-4 text-sm text-body">We send the receipt to your email.</p>
            {data.whatsappReceipt && <label className="mt-2 flex items-start gap-2.5 text-sm"><input type="checkbox" checked={b.whatsapp} onChange={(e) => setB({ ...b, whatsapp: e.target.checked })} className="mt-0.5 h-4 w-4 shrink-0 accent-primary" /><span>Also send it on WhatsApp to this mobile number</span></label>}
          </Card>
          {q.total > 0 && providers.length > 1 && (
            <Card title="How do you want to pay?"><div className="space-y-2">{providers.map((p) => <label key={p.key} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold ${provider === p.key ? 'border-primary bg-primary-light' : 'border-slate-200'}`}><input type="radio" name="provider" checked={provider === p.key} onChange={() => setProvider(p.key)} className="accent-primary" /> {p.label}</label>)}</div></Card>
          )}
          {leadRules && <Card title="How leads work"><dl className="space-y-3 text-sm">{[['What counts as a lead', leadRules.definition], ['How leads arrive', leadRules.delivery], ['If the number is not reached', leadRules.unused]].map(([t, d]) => <div key={t}><dt className="font-semibold text-heading">{t}</dt><dd className="mt-0.5 whitespace-pre-line text-body">{d}</dd></div>)}<p>A wrong lead can be reported within {leadRules.reportDays} days.</p></dl></Card>}
        </div>

        <aside className="card p-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-bold text-heading">{plan.name}</h2>
          <p className="text-sm text-muted">{plan.durationDays} days{plan.leads && ` · ${plan.leads} leads`}</p>
          <ul className="mt-3 space-y-1.5 text-sm">{plan.features.map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {x}</li>)}</ul>
          <div className="mt-4 border-t border-slate-100 pt-4">
            <label htmlFor="coupon" className="label">Coupon</label>
            <div className="flex gap-2"><TextInput id="coupon" value={code} maxLength={20} onChange={(e) => setCode(e.target.value.toUpperCase())} />
              {q.coupon ? <button type="button" className="btn-outline" onClick={() => { setCode(''); setCoupon(''); }}>Remove</button> : <button type="button" className="btn-outline" disabled={!code || busyPrice} onClick={() => setCoupon(code)}>Apply</button>}</div>
            {data.couponError && <p className="mt-1.5 text-[13px] text-danger">{data.couponError}</p>}
          </div>
          <dl className={`mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm ${busyPrice ? 'opacity-50' : ''}`}>
            {[['Package price', q.list], q.discount > 0 && [`Coupon ${q.coupon}`, -q.discount], q.gstRate > 0 && ['Before tax', q.base], q.gstRate > 0 && [`GST ${q.gstRate}%`, q.tax]].filter(Boolean).map(([l, n]) => <div key={l} className="flex justify-between"><dt>{l}</dt><dd>{n < 0 ? `−${rupees(-n)}` : rupees(n)}</dd></div>)}
            <div className="flex justify-between border-t border-slate-100 pt-3 text-lg font-extrabold text-heading"><dt>To pay</dt><dd>{rupees(q.total)}</dd></div>
          </dl>
          <label className="mt-4 flex items-start gap-2.5 text-[13px] leading-5"><input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} aria-invalid={Boolean(f.accept)} className="mt-0.5 h-4 w-4 shrink-0 accent-primary" /><span>I accept the <a className="font-semibold text-primary underline" href={`${SITE_URL}/terms-of-service`} target="_blank" rel="noreferrer">terms</a> and the refund rule: {plan.refundPolicy}</span></label>
          {f.accept && <p className="mt-1 text-[13px] text-danger">{f.accept}</p>}
          <button className="btn-primary mt-4 w-full" disabled={a.busy || busyPrice || (properties && !properties.length)}>{a.busy ? <Spinner /> : <Lock className="h-4 w-4" />} {q.total === 0 ? 'Start package' : `Pay ${rupees(q.total)}`}</button>
          <p className="mt-3 text-center text-xs text-muted">One payment. It does not renew by itself.</p>
        </aside>
      </div>
    </form>
  );
}
