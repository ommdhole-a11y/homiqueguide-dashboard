import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ListChecks, Phone, MessageCircle } from 'lucide-react';
import { app } from '../../lib/api';
import { fmtDateTime, telLink, waLink } from '../../lib/format';
import { PropertyThumb } from './LeadsList';
import { PageHeader, Empty, Loading, Tabs, useLoad, ErrorBox } from '../../components/kit';

const tz = new Date().getTimezoneOffset();

export default function FollowUps() {
  const [bucket, setBucket] = useState('today');
  const { data, error, loading, reload, setData } = useLoad(() => app.get('/follow-ups', { bucket, tzOffset: tz }).then((r) => r.data), [bucket]);
  const toggle = async (f) => {
    setData(data.filter((x) => x.id !== f.id));
    try {
      await app.patch(`/follow-ups/${f.id}`, { done: !f.done });
    } catch {
      reload();
    }
  };
  return (
    <div>
      <PageHeader title="Follow-ups" subtitle="Calls and messages you planned. Tick them off as you go." />
      <Tabs tabs={[{ value: 'overdue', label: 'Overdue' }, { value: 'today', label: 'Today' }, { value: 'upcoming', label: 'Upcoming' }, { value: 'done', label: 'Done' }]} value={bucket} onChange={setBucket} />
      {loading && !data ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : !data.length ? (
        <div className="card"><Empty Icon={ListChecks} title={bucket === 'overdue' ? 'Nothing overdue' : 'Nothing here'}>Add follow-ups from a lead's page.</Empty></div>
      ) : (
        <ul className="card divide-y divide-slate-100">
          {data.map((f) => (
            <li key={f.id} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
              <input type="checkbox" checked={f.done} onChange={() => toggle(f)} className="h-5 w-5 accent-[#6633EC]" aria-label={`Mark follow-up with ${f.leadName} ${f.done ? 'not done' : 'done'}`} />
              <PropertyThumb url={f.propertyCover} className="hidden h-12 w-16 sm:flex" />
              <div className="min-w-0 flex-1">
                <Link to={`/leads/${f.leadId}`} className="font-semibold text-heading hover:text-primary">{f.leadName}</Link>
                <p className={`text-[13px] ${bucket === 'overdue' ? 'font-medium text-danger' : 'text-muted'}`}>{fmtDateTime(f.dueAt)}</p>
                {f.propertyTitle && <p className="truncate text-xs text-muted">{f.propertyTitle}</p>}
                {f.note && <p className="text-sm text-body">{f.note}</p>}
              </div>
              <a href={telLink(f.leadPhone)} className="rounded-lg p-2 text-primary hover:bg-primary-light" aria-label={`Call ${f.leadName}`}><Phone className="h-4 w-4" /></a>
              <a href={waLink(f.leadPhone)} target="_blank" rel="noreferrer" className="rounded-lg p-2 text-success hover:bg-success/10" aria-label={`WhatsApp ${f.leadName}`}><MessageCircle className="h-4 w-4" /></a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
