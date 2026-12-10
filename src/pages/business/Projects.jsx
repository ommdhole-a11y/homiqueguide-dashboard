import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, HardHat } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { app } from '../../lib/api';
import { inr } from '../../lib/format';
import { PageHeader, Badge, Empty, Loading, useLoad, ErrorBox } from '../../components/kit';
import { ProjectForm, PROJECT_STATUS } from './projectForm';

export default function Projects() {
  const { account } = useAuth();
  const org = account.organizations.find((o) => o.type === 'developer');
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const { data, error, loading, reload } = useLoad(() => app.get(`/organizations/${org.id}/projects`).then((r) => r.data), [org.id]);
  const canEdit = ['owner', 'admin', 'manager'].includes(org.role);
  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle={`${org.name} · inventory, bookings and partner leads per project`}
        actions={canEdit && <button className="btn-primary" onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> New project</button>}
      />
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorBox error={error} onRetry={reload} />
      ) : !data.length ? (
        <div className="card"><Empty Icon={HardHat} title="No projects yet">Add a project, then its towers and units to track availability and bookings.</Empty></div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {data.map((p) => (
            <li key={p.id}>
              <Link to={`/projects/${p.id}`} className="card block p-5 transition hover:shadow-lift">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-lg font-bold text-heading">{p.name}</p>
                    <p className="text-sm text-muted">{[p.locality, p.city].filter(Boolean).join(', ') || '—'}</p>
                  </div>
                  <Badge tone="purple">{PROJECT_STATUS[p.status]}</Badge>
                </div>
                <p className="mt-2 text-sm font-semibold text-primary">{p.priceFrom ? `${inr(p.priceFrom)} – ${inr(p.priceTo)}` : 'Price not set'}</p>
                <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
                  {[['Units', p.units, 'text-heading'], ['Available', p.available, 'text-success'], ['Booked', p.booked, 'text-warning'], ['Sold', p.sold, 'text-primary']].map(([l, n, c]) => (
                    <div key={l} className="rounded-xl bg-slate-50 py-2"><p className={`text-lg font-extrabold ${c}`}>{n}</p><p className="text-muted">{l}</p></div>
                  ))}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {creating && <ProjectForm open orgId={org.id} onClose={() => setCreating(false)} onSaved={(p) => navigate(`/projects/${p.id}`)} />}
    </div>
  );
}
