import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, Download, XCircle } from 'lucide-react';
import { API_BASE, app, SITE_URL } from '../../lib/api';
import { fmtDate, fmtDateTime } from '../../lib/format';
import { ORDER_LABEL, ORDER_TONE, SUB_LABEL, SUB_TONE, rupees } from '../../lib/billing';
import { payWithRazorpay } from '../../lib/pay';
import { useAuth } from '../../context/AuthContext';
import { Badge, Card, ErrorBox, Loading, useAction, useLoad } from '../../components/kit';
import { Alert, Field, Spinner, TextInput } from '../../components/ui';

const PAID = ['paid', 'partially_refunded', 'refunded'];
export default function OrderDetail() {
  const { id } = useParams();
  const { state } = useLocation();
  const { refresh } = useAuth();
  const { data: o, error, loading, reload } = useLoad(() => app.get(`/orders/${id}`).then((r) => r.data), [id]);
  const a = useAction();
  const [tries, setTries] = useState(0);
  // The bank can be a little slower than this page: look again a few times.
  const waiting = o && ['created', 'failed'].includes(o.status) && o.provider === 'razorpay';
  useEffect(() => {
    if (!waiting || tries >= 6) return undefined;
    // The first and the last look ask Razorpay itself, the others only our server.
    const ask = tries === 0 || tries === 5 ? app.post(`/orders/${id}/check`).catch(() => {}) : Promise.resolve();
    let t;
    let live = true;
    ask.then(() => { if (live) t = setTimeout(() => { setTries(tries + 1); reload(); }, tries === 0 ? 1000 : 5000); });
    return () => { live = false; clearTimeout(t); };
  }, [waiting, tries, reload, id]);
  if (loading && !o) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const run = async (fn) => { await a.run(fn); reload(); refresh(); };
  const [Icon, tone, head, text] = PAID.includes(o.status)
    ? [CheckCircle2, 'text-success bg-success/10', o.status === 'paid' ? 'Payment received' : ORDER_LABEL[o.status], o.package?.status === 'waiting' ? (o.propertyId ? 'Your package starts when the listing is live.' : 'Your package starts after the one you have now.') : o.package?.status === 'active' ? `Your package is active until ${fmtDate(o.package.endsAt)}.` : '']
    : o.status === 'checking' ? [Clock, 'text-sky-700 bg-sky-100', 'We are checking your payment', 'Our team compares the reference with the bank. You get a notification when the package starts.']
    : o.status === 'failed' ? [XCircle, 'text-danger bg-danger/10', 'Payment did not go through', o.problem || 'No package was started. If money left your account, it is found by our hourly check or returned by your bank.']
    : [Clock, 'text-warning bg-warning/15', o.status === 'expired' ? 'This order has expired' : 'Waiting for your payment', o.status === 'expired' ? 'Start a new order to buy this package.' : 'Nothing starts until the payment is confirmed.'];
  const lines = [['Package price', o.list], o.discount > 0 && [`Coupon ${o.coupon}`, -o.discount], o.gstRate > 0 && ['Before tax', o.base], o.gstRate > 0 && [`GST ${o.gstRate}%`, o.tax]].filter(Boolean);
  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/orders" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary"><ArrowLeft className="h-4 w-4" /> Billing</Link>
      <div className="card p-6 text-center">
        <span className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${tone}`}><Icon className="h-9 w-9" /></span>
        <h1 className="mt-4 text-2xl font-extrabold">{head}</h1>
        {text && <p className="mx-auto mt-1 max-w-lg text-sm text-body">{text}</p>}
        {(a.error || state?.error) && !PAID.includes(o.status) && <div className="mt-4 text-left"><Alert>{a.error || state.error}</Alert></div>}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {o.client && o.provider === 'razorpay' && <button className="btn-primary" disabled={a.busy} onClick={() => run(() => payWithRazorpay(o, o.client))}>{a.busy && <Spinner />} Pay {rupees(o.total)}</button>}
          {waiting && <button className="btn-outline" disabled={a.busy} onClick={() => run(() => app.post(`/orders/${id}/check`))}>Check payment</button>}
          {o.client?.test && <><button className="btn-primary" disabled={a.busy} onClick={() => run(() => app.post(`/orders/${id}/confirm`, { result: 'ok' }))}>Test: payment works</button><button className="btn-outline" disabled={a.busy} onClick={() => run(() => app.post(`/orders/${id}/confirm`, { result: 'fail' }))}>Test: payment fails</button></>}
          {o.invoice && <a href={`${API_BASE}/app/orders/${id}/invoice.pdf`} className="btn-outline"><Download className="h-4 w-4" /> Download receipt</a>}
          {PAID.includes(o.status) && <Link to="/packages" className="btn-primary">My packages</Link>}
          {o.status === 'expired' && <Link to={`/checkout?plan=${o.plan.code}`} className="btn-primary">Order again</Link>}
        </div>
      </div>
      {o.client?.upiId && <Upi o={o} busy={a.busy} fields={a.fields} send={(utr) => run(() => app.post(`/orders/${id}/utr`, { utr }))} />}
      <Card className="mt-5" title={`Order ${o.number}`} subtitle={fmtDateTime(o.createdAt)} actions={<Badge tone={ORDER_TONE[o.status]}>{ORDER_LABEL[o.status]}</Badge>}>
        <dl className="space-y-2.5 text-sm">
          <div className="flex justify-between gap-4"><dt className="text-muted">Package</dt><dd className="text-right font-semibold text-heading">{o.plan.name}, {o.plan.durationDays} days{o.plan.leads && `, ${o.plan.leads} leads`}</dd></div>
          {o.propertyTitle && <div className="flex justify-between gap-4"><dt className="text-muted">Property</dt><dd className="text-right font-semibold text-heading">{o.propertyTitle}</dd></div>}
          {o.package && <div className="flex justify-between gap-4"><dt className="text-muted">Status</dt><dd><Badge tone={SUB_TONE[o.package.status]}>{SUB_LABEL[o.package.status]}</Badge></dd></div>}
          <div className="flex justify-between gap-4"><dt className="text-muted">Billed to</dt><dd className="text-right">{o.billing.businessName || o.billing.name}<br />{o.billing.address}, {o.billing.city}, {o.billing.state} {o.billing.postalCode}{o.billing.gstin && <><br />GSTIN {o.billing.gstin}</>}</dd></div>
          {lines.map(([l, n]) => <div key={l} className="flex justify-between"><dt className="text-muted">{l}</dt><dd>{n < 0 ? `−${rupees(-n)}` : rupees(n)}</dd></div>)}
          <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-extrabold text-heading"><dt>Total</dt><dd>{rupees(o.total)}</dd></div>
          {o.invoice && <div className="flex justify-between"><dt className="text-muted">Receipt number</dt><dd>{o.invoice}</dd></div>}
          {o.refunds.map((r) => <div key={r.createdAt} className="flex justify-between"><dt className="text-muted">Refund, {fmtDate(r.createdAt)} ({r.status === 'done' ? 'sent' : r.status === 'pending' ? 'on its way' : 'failed'})</dt><dd>{rupees(r.amount)}</dd></div>)}
        </dl>
        <p className="mt-4 border-t border-slate-100 pt-4 text-[13px] text-muted">Refund rule for this order: {o.plan.refundPolicy} Need help? <a href={`${SITE_URL}/contact-us`} className="font-semibold text-primary underline">Contact us</a> with the order number.</p>
      </Card>
    </div>
  );
}

function Upi({ o, busy, fields, send }) {
  const [utr, setUtr] = useState('');
  return (
    <Card className="mt-5" title="Pay by UPI">
      <form className="space-y-4 text-sm" onSubmit={(e) => { e.preventDefault(); send(utr.trim()); }}>
        <div className="flex flex-col items-center gap-5 rounded-2xl bg-slate-50 p-5 sm:flex-row sm:items-start">
          {o.client.qr && <img src={o.client.qr} alt={`UPI QR code to pay ${rupees(o.total)} to ${o.client.upiName}`} width="208" height="208" className="h-52 w-52 shrink-0 rounded-xl border border-slate-200 bg-white p-2" />}
          <div className="w-full min-w-0 space-y-3">
            <p className="font-semibold text-heading">1. Scan with any UPI app, or pay to this UPI ID</p>
            <dl className="space-y-2">{[['Pay to', o.client.upiName], ['Amount', rupees(o.total)], ['UPI ID', o.client.upiId], ['Note', o.number]].map(([l, v]) => <div key={l} className="flex justify-between gap-4 border-b border-slate-200 pb-2"><dt className="text-muted">{l}</dt><dd className="min-w-0 select-all break-all text-right font-bold text-heading">{v}</dd></div>)}</dl>
            <a href={o.client.link} className="btn-primary w-full sm:hidden">Pay {rupees(o.total)} in UPI app</a>
            <p className="text-muted">Your UPI app may show the account holder&apos;s name instead of {o.client.upiName}. Check that the UPI ID is the same.</p>
          </div>
        </div>
        <Field id="utr" label="2. Type the UTR / reference number from your UPI app" error={fields.utr}><TextInput id="utr" value={utr} maxLength={22} onChange={(e) => setUtr(e.target.value)} error={fields.utr} /></Field>
        <button className="btn-primary" disabled={busy || utr.trim().length < 10}>{busy && <Spinner />} Send for checking</button>
        <p className="text-muted">We never ask for your UPI PIN or OTP.</p>
      </form>
    </Card>
  );
}
