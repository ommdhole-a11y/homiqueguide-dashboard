import { MessageSquareText, Building, CalendarDays } from 'lucide-react';
import { app, fileUrl, SITE_URL } from '../../lib/api';
import { inr, fmtDate, fmtDateTime } from '../../lib/format';
import { publicUrl } from '../../lib/listing';
import { PageHeader, Badge, Empty, Loading, useLoad, ErrorBox } from '../../components/kit';

const STATUS = { sent: ['Sent', 'purple'], in_progress: ['Owner responded', 'blue'], closed: ['Closed', 'gray'] };

export default function Enquiries() {
  const { data, error, loading, reload } = useLoad(() => app.get('/enquiries').then((r) => r.data), []);
  return (
    <div>
      <PageHeader title="My enquiries" subtitle="Properties you contacted while signed in, and any site visits planned." />
      {loading && !data ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : !data.length ? (
        <div className="card"><Empty Icon={MessageSquareText} title="No enquiries yet" action={<a href={`${SITE_URL}/properties`} className="btn-primary">Browse properties</a>}>Use “Contact owner” on a property page while signed in and it appears here.</Empty></div>
      ) : (
        <ul className="card divide-y divide-slate-100">
          {data.map((e) => (
            <li key={e.id} className="flex gap-4 px-4 py-4 sm:px-5">
              <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                {e.property?.coverUrl ? <img src={fileUrl(e.property.coverUrl)} alt="" className="h-full w-full object-cover" /> : <Building className="m-auto mt-5 h-6 w-6 text-slate-300" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {e.property ? <a href={publicUrl(e.property)} className="font-semibold text-heading hover:text-primary">{e.property.title}</a> : <span className="font-semibold text-heading">Listing removed</span>}
                  <Badge tone={STATUS[e.status][1]}>{STATUS[e.status][0]}</Badge>
                </div>
                {e.property && <p className="text-[13px] text-muted">{[e.property.locality, e.property.city].filter(Boolean).join(', ')} · {inr(e.property.price)}</p>}
                <p className="mt-1 text-xs text-muted">Sent {fmtDate(e.createdAt)}</p>
                {e.visits.map((v, i) => (
                  <p key={i} className="mt-1 inline-flex items-center gap-1 text-[13px] text-body"><CalendarDays className="h-3.5 w-3.5 text-primary" /> Site visit {fmtDateTime(v.scheduledAt)} ({v.status.replace('_', ' ')})</p>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
