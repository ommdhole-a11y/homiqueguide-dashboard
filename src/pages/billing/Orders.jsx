import { Link } from 'react-router-dom';
import { Receipt } from 'lucide-react';
import { app } from '../../lib/api';
import { fmtDate } from '../../lib/format';
import { ORDER_LABEL, ORDER_TONE, rupees } from '../../lib/billing';
import { PageHeader, Badge, Empty, Loading, ErrorBox, useLoad } from '../../components/kit';

export default function Orders() {
  const { data, error, loading, reload } = useLoad(() => app.get('/orders').then((r) => r.data), []);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  return (
    <div>
      <PageHeader title="Billing" subtitle="Your orders and receipts." />
      {!data.length ? <div className="card"><Empty Icon={Receipt} title="No orders yet" action={<Link to="/packages" className="btn-primary">See packages</Link>}>When you buy a package, the order and receipt appear here.</Empty></div> : (
        <ul className="card divide-y divide-slate-100">{data.map((o) => (
          <li key={o.id}><Link to={`/orders/${o.id}`} className="flex flex-wrap items-center gap-3 px-5 py-4 text-sm hover:bg-slate-50">
            <span className="min-w-0 flex-1"><span className="block font-semibold text-heading">{o.plan.name}</span><span className="block truncate text-xs text-muted">{o.number} · {fmtDate(o.createdAt)}{o.propertyTitle && ` · ${o.propertyTitle}`}</span></span>
            <span className="font-bold text-heading">{rupees(o.total)}</span><Badge tone={ORDER_TONE[o.status]}>{ORDER_LABEL[o.status]}</Badge>
          </Link></li>
        ))}</ul>
      )}
    </div>
  );
}
