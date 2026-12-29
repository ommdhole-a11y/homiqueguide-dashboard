import { useState } from 'react';
import { Copy, Handshake } from 'lucide-react';
import { app, SITE_URL } from '../../lib/api';
import { fmtDate } from '../../lib/format';
import { rupees } from '../../lib/billing';
import { PageHeader, Badge, Card, Empty, Loading, ErrorBox, Stat, useLoad } from '../../components/kit';
import { Alert } from '../../components/ui';

const LABEL = { submitted: 'Submitted', under_review: 'Under review', approved: 'Approved', rejected: 'Not approved', suspended: 'Paused' };
const TONE = { submitted: 'amber', under_review: 'blue', approved: 'green', rejected: 'red', suspended: 'red', pending: 'amber', paid: 'green', cancelled: 'gray' };

// Referring businesses to HomiqueGuide itself (developer projects are separate).
export default function Programme() {
  const { data, error, loading, reload } = useLoad(() => app.get('/partner-programme').then((r) => r.data), []);
  const [copied, setCopied] = useState(false);
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const head = <PageHeader title="Partner programme" subtitle="Refer owners, brokers and builders to HomiqueGuide." />;
  if (!data) return <div>{head}<div className="card"><Empty Icon={Handshake} title="You have not applied yet" action={<a className="btn-primary" href={`${SITE_URL}/packages/channel-partners#talk`}>Apply now</a>}>Already applied? Use the same mobile number or email here, and verify it in your profile.</Empty></div></div>;
  const link = `${SITE_URL}/advertise-with-us?ref=${data.code}`;
  const sum = (s) => rupees(data.commissions.filter((c) => c.status === s).reduce((n, c) => n + c.amount, 0));
  return (
    <div className="space-y-5">
      {head}
      <Card title="Your application" actions={<Badge tone={TONE[data.status]}>{LABEL[data.status]}</Badge>}>
        <p className="text-sm text-body">{{ submitted: 'Our team will review it and may call you.', under_review: 'Our team is checking your details.', approved: 'Share your link. We remember it for 30 days on the visitor’s browser.', rejected: 'This application was not approved.', suspended: 'Your link does not count new referrals right now.' }[data.status]}</p>
        {data.note && data.status !== 'approved' && <div className="mt-3"><Alert tone="info">{data.note}</Alert></div>}
        {data.code && <div className="mt-4 flex flex-wrap items-center gap-2"><code className="min-w-0 flex-1 truncate rounded-xl bg-slate-100 px-3 py-2.5 text-sm">{link}</code><button className="btn-primary" onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true))}><Copy className="h-4 w-4" /> {copied ? 'Copied' : 'Copy link'}</button></div>}
      </Card>
      {data.code && <>
        <div className="grid gap-3 sm:grid-cols-4"><Stat label="Referrals" value={data.referrals.length} /><Stat label="Commission pending" value={sum('pending')} /><Stat label="Approved" value={sum('approved')} /><Stat label="Paid" value={sum('paid')} /></div>
        <p className="text-sm text-body">{data.commissionPct == null ? 'No commission rate is agreed with you yet. Talk to our team before you refer paid business.' : `Your agreed rate is ${data.commissionPct}% of the package price before tax, on paid orders from your link.`}</p>
        <Card title="Referrals" padded={false}>{data.referrals.length ? <ul className="divide-y divide-slate-100">{data.referrals.map((r, i) => <li key={i} className="flex justify-between px-5 py-3 text-sm"><span className="font-semibold text-heading">{r.name}</span><span className="text-muted">{r.stage} · {fmtDate(r.createdAt)}</span></li>)}</ul> : <Empty title="No referrals yet">People who ask for a call after opening your link appear here.</Empty>}</Card>
        {data.commissions.length > 0 && <Card title="Commission" padded={false}><ul className="divide-y divide-slate-100">{data.commissions.map((c) => <li key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm"><span className="flex-1"><b className="text-heading">{rupees(c.amount)}</b> <span className="text-muted">{c.pct}% of {rupees(c.base)} · {c.order} · {fmtDate(c.createdAt)}{c.reference && ` · ref ${c.reference}`}</span></span><Badge tone={TONE[c.status]}>{c.status}</Badge></li>)}</ul></Card>}
      </>}
    </div>
  );
}
