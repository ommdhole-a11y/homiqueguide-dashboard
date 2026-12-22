import { CalendarDays, Video } from 'lucide-react';
import { app, SITE_URL } from '../../lib/api';
import { fmtDateTime, toDate } from '../../lib/format';
import { PageHeader, Badge, Empty, Loading, useLoad, ErrorBox, useAction } from '../../components/kit';
import { Alert } from '../../components/ui';

export default function MyVisits() {
  const { data, error, loading, reload } = useLoad(() => app.get('/my-visits').then((r) => r.data), []);
  const a = useAction();
  const cancel = async (id) => { if (await a.run(() => app.post(`/my-visits/${id}/cancel`))) reload(); };
  return (
    <div>
      <PageHeader title="My visits" subtitle="Property visits you booked. Visiting is free: never pay for a visit or a gate pass." />
      {a.error && <div className="mb-4"><Alert>{a.error}</Alert></div>}
      {loading && !data ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : !data.length ? (
        <div className="card"><Empty Icon={CalendarDays} title="No visits booked" action={<a className="btn-primary" href={`${SITE_URL}/properties`}>Browse properties</a>}>Open a listing and pick a free time.</Empty></div>
      ) : (
        <ul className="card divide-y divide-slate-100">
          {data.map((v) => {
            const open = v.status === 'scheduled' && toDate(v.startsAt) > new Date();
            return (
              <li key={v.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <a href={`${SITE_URL}/properties/${v.slug}`} className="font-semibold text-heading hover:text-primary">{v.title}</a>
                  <p className="text-[13px] text-muted">{fmtDateTime(v.startsAt)} · {[v.locality, v.city].filter(Boolean).join(', ')}</p>
                </div>
                <Badge tone={v.status === 'completed' ? 'green' : v.status === 'scheduled' ? 'purple' : 'gray'}>{v.status.replace('_', ' ')}</Badge>
                {open && v.link && <a className="btn-outline px-3 py-1.5 text-xs" href={v.link} target="_blank" rel="noreferrer"><Video className="h-4 w-4" /> Join video</a>}
                {open && <button className="btn-ghost text-xs text-danger" disabled={a.busy} onClick={() => cancel(v.id)}>Cancel</button>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
