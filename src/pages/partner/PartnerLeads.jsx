import { Link } from 'react-router-dom';
import { Users2 } from 'lucide-react';
import { app } from '../../lib/api';
import { fmtDate } from '../../lib/format';
import { PageHeader, Badge, Empty, Loading, ErrorBox, useLoad } from '../../components/kit';
import { stageTone } from '../leads/LeadsList';

export default function PartnerLeads() {
  const { data, error, loading, reload } = useLoad(() => app.get('/partner/leads').then((r) => r.data), []);
  return (
    <div>
      <PageHeader title="My registered leads" subtitle="Buyers you registered and their progress with the developer." />
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorBox error={error} onRetry={reload} />
      ) : !data.length ? (
        <div className="card"><Empty Icon={Users2} title="No leads registered yet" action={<Link to="/partner" className="btn-primary">Register a buyer</Link>} /></div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-muted">
              <tr><th className="px-5 py-3">Buyer</th><th className="px-3 py-3">Project</th><th className="px-3 py-3">Stage</th><th className="px-5 py-3">Registered</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((l) => (
                <tr key={l.id}>
                  <td className="px-5 py-3"><Link to={`/leads/${l.id}`} className="font-semibold text-heading hover:text-primary">{l.name}</Link><p className="text-xs text-muted">{l.phone}</p></td>
                  <td className="px-3 py-3">{l.project_name}<p className="text-xs text-muted">{l.developer}</p></td>
                  <td className="px-3 py-3"><Badge tone={stageTone(l.stage)}>{l.stageLabel}</Badge></td>
                  <td className="px-5 py-3 text-muted">{fmtDate(l.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
