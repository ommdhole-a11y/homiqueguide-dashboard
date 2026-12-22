import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Video, Phone, Check, X, UserX } from 'lucide-react';
import { app } from '../../lib/api';
import { fmtTime, toDate, telLink } from '../../lib/format';
import { PageHeader, Badge, Empty, Loading, Tabs, useLoad, ErrorBox, Modal, TextArea, useAction } from '../../components/kit';
import { Alert, Spinner } from '../../components/ui';

const TONE = { scheduled: 'purple', completed: 'green', cancelled: 'gray', no_show: 'red' };
const dayLabel = (d) => {
  const today = new Date();
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = Math.round((x - t) / 864e5);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
};

export default function Visits() {
  const [range, setRange] = useState('upcoming');
  const { data, error, loading, reload } = useLoad(() => app.get('/visits', { range }).then((r) => r.data), [range]);
  const [closing, setClosing] = useState(null);
  const [outcome, setOutcome] = useState('');
  const a = useAction();

  const groups = [];
  for (const v of data || []) {
    const label = dayLabel(toDate(v.scheduledAt));
    const g = groups.at(-1);
    if (g?.label === label) g.items.push(v);
    else groups.push({ label, items: [v] });
  }
  const update = async (v, status) => {
    if (await a.run(() => app.patch(`/visits/${v.id}`, { status, outcome }))) {
      setClosing(null);
      setOutcome('');
      reload();
    }
  };

  return (
    <div>
      <PageHeader title="Site visits" subtitle="Your visit calendar. Schedule visits from a lead's page." />
      <Tabs tabs={[{ value: 'upcoming', label: 'Upcoming' }, { value: 'past', label: 'Past & closed' }, { value: 'all', label: 'All' }]} value={range} onChange={setRange} />
      {loading && !data ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : !data.length ? (
        <div className="card"><Empty Icon={CalendarDays} title="No site visits here">Open a lead and choose “Schedule” to plan a visit.</Empty></div>
      ) : (
        <div className="space-y-5">
          {groups.map((g) => (
            <section key={g.label}>
              <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-muted">{g.label}</h2>
              <ul className="card divide-y divide-slate-100">
                {g.items.map((v) => (
                  <li key={v.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5">
                    <div className="w-16 shrink-0 text-center"><p className="text-lg font-extrabold text-heading">{fmtTime(v.scheduledAt)}</p></div>
                    <div className="min-w-0 flex-1">
                      <Link to={`/leads/${v.leadId}`} className="font-semibold text-heading hover:text-primary">{v.leadName}</Link>
                      <p className="truncate text-[13px] text-muted">{v.propertyTitle || 'No property'}{v.assignedName ? ` · ${v.assignedName}` : ''}</p>
                      {v.outcome && <p className="text-[13px] text-body">{v.outcome}</p>}
                    </div>
                    <Badge tone={TONE[v.status]}>{v.status.replace('_', ' ')}</Badge>
                    <div className="flex gap-1">
                      <a href={telLink(v.leadPhone)} className="rounded-lg p-2 text-primary hover:bg-primary-light" aria-label={`Call ${v.leadName}`}><Phone className="h-4 w-4" /></a>
                      {v.videoLink && v.status === 'scheduled' && <a href={v.videoLink} target="_blank" rel="noreferrer" className="rounded-lg p-2 text-primary hover:bg-primary-light" aria-label={`Video visit with ${v.leadName}`}><Video className="h-4 w-4" /></a>}
                      {v.status === 'scheduled' && <button className="btn-outline px-3 py-1.5 text-xs" onClick={() => setClosing(v)}>Update</button>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      <Modal open={Boolean(closing)} onClose={() => setClosing(null)} title={`Visit with ${closing?.leadName || ''}`}>
        <div className="space-y-4">
          {a.error && <Alert>{a.error}</Alert>}
          <TextArea value={outcome} onChange={(e) => setOutcome(e.target.value)} placeholder="How did it go? (optional)" aria-label="Outcome" />
          <div className="grid gap-2 sm:grid-cols-3">
            <button className="btn-primary" disabled={a.busy} onClick={() => update(closing, 'completed')}>{a.busy ? <Spinner /> : <Check className="h-4 w-4" />} Completed</button>
            <button className="btn-outline" disabled={a.busy} onClick={() => update(closing, 'no_show')}><UserX className="h-4 w-4" /> No-show</button>
            <button className="btn-danger" disabled={a.busy} onClick={() => update(closing, 'cancelled')}><X className="h-4 w-4" /> Cancelled</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
