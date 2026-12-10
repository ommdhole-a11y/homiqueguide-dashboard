import { Wallet } from 'lucide-react';
import { app } from '../../lib/api';
import { inr, fmtDate } from '../../lib/format';
import { PageHeader, Badge, Empty, Loading, ErrorBox, useLoad, Stat } from '../../components/kit';

const TONE = { pending: 'amber', approved: 'blue', paid: 'green', cancelled: 'gray' };

export default function PartnerCommissions() {
  const { data, error, loading, reload } = useLoad(() => app.get('/partner/commissions').then((r) => r.data), []);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  return (
    <div>
      <PageHeader title="Commissions" subtitle="Created when a buyer you registered books a unit. The developer updates the status." />
      <div className="mb-5 grid grid-cols-3 gap-3">
        <Stat label="Pending" value={inr(data.totals.pending)} tone="amber" />
        <Stat label="Approved" value={inr(data.totals.approved)} tone="blue" />
        <Stat label="Paid" value={inr(data.totals.paid)} tone="green" />
      </div>
      {!data.commissions.length ? (
        <div className="card"><Empty Icon={Wallet} title="No commissions yet" /></div>
      ) : (
        <ul className="card divide-y divide-slate-100">
          {data.commissions.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-heading">{inr(c.amount)} · {c.buyer_name}</p>
                <p className="text-xs text-muted">{c.developer} · {c.project_name} {c.unit_no || ''} · booking {inr(c.booking_amount)} · {fmtDate(c.created_at)}</p>
              </div>
              <Badge tone={TONE[c.status]}>{c.status}</Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
