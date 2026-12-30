import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Users2, Search, LayoutList, Columns3, Phone, MessageCircle, Building, HardHat, Download, AlarmClock, MapPin, CalendarClock, ChevronRight } from 'lucide-react';
import { API_BASE, app, fileUrl } from '../../lib/api';
import { timeAgo, telLink, waLink, fmtDateTime, toDate } from '../../lib/format';
import { priceText } from '../../listing-form/options';

// Small photo of the listing the lead asked about.
export function PropertyThumb({ url, className = 'h-12 w-16' }) {
  return (
    <span className={`flex ${className} shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200/70`}>
      {url ? <img src={fileUrl(url.replace('.webp', '-640.webp'))} alt="" loading="lazy" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.src = fileUrl(url); }} /> : <Building className="h-5 w-5 text-slate-300" />}
    </span>
  );
}

const tzOffset = new Date().getTimezoneOffset();
function FollowUpBar() {
  const overdue = useLoad(() => app.get('/follow-ups', { bucket: 'overdue', tzOffset }).then((r) => r.data), []);
  const today = useLoad(() => app.get('/follow-ups', { bucket: 'today', tzOffset }).then((r) => r.data), []);
  const upcoming = useLoad(() => app.get('/follow-ups', { bucket: 'upcoming', tzOffset }).then((r) => r.data), []);
  const items = [
    ['Overdue', overdue.data?.length, 'bg-red-50 text-danger ring-red-100', AlarmClock],
    ['Due today', today.data?.length, 'bg-amber-50 text-amber-700 ring-amber-100', CalendarClock],
    ['Upcoming', upcoming.data?.length, 'bg-primary-light text-primary ring-primary/10', CalendarClock],
  ];
  return (
    <Link to="/follow-ups" className="mb-4 grid gap-2 sm:grid-cols-3">
      {items.map(([label, n, tone, Icon]) => (
        <span key={label} className={`flex items-center justify-between rounded-2xl px-4 py-3 ring-1 transition hover:-translate-y-0.5 hover:shadow-card ${tone}`}>
          <span className="flex items-center gap-2 text-sm font-semibold"><Icon className="h-4 w-4" /> {label} follow-ups</span>
          <span className="flex items-center gap-1 text-lg font-extrabold">{n ?? '…'}<ChevronRight className="h-4 w-4 opacity-60" /></span>
        </span>
      ))}
    </Link>
  );
}
import { PageHeader, Badge, Empty, Loading, Pager, useLoad, ErrorBox, Modal, Select, TextArea, useAction } from '../../components/kit';
import { Alert, Field, TextInput, Spinner } from '../../components/ui';

export const STAGES = [
  { value: 'new', label: 'New', tone: 'purple' },
  { value: 'contacted', label: 'Contacted', tone: 'blue' },
  { value: 'qualified', label: 'Qualified', tone: 'blue' },
  { value: 'visit_scheduled', label: 'Visit scheduled', tone: 'amber' },
  { value: 'visit_done', label: 'Visit done', tone: 'amber' },
  { value: 'negotiation', label: 'Negotiation', tone: 'amber' },
  { value: 'won', label: 'Won', tone: 'green' },
  { value: 'lost', label: 'Lost', tone: 'red' },
];
export const stageTone = (s) => STAGES.find((x) => x.value === s)?.tone || 'gray';
const SOURCE = {
  property_enquiry: 'Website enquiry',
  builder_page: 'Your builder page',
  site_visit_request: 'Visit request',
  channel_partner: 'Channel partner',
  walk_in: 'Walk-in',
  phone: 'Phone call',
  referral: 'Referral',
  social: 'Social media',
  other: 'Other',
  contact: 'Contact form',
  whatsapp_click: 'WhatsApp chat',
  whatsapp_bot: 'WhatsApp bot',
  call_click: 'Phone number viewed',
};
const SCORE_TONE = { hot: 'red', warm: 'amber', cold: 'gray' };
export const ScoreBadge = ({ lead }) => (lead.score ? <Badge tone={SCORE_TONE[lead.score] || 'gray'}><span title={lead.scoreReason}>{lead.score[0].toUpperCase() + lead.score.slice(1)}</span></Badge> : null);
export const sourceLabel = (s) => SOURCE[s] || s;

function AddLead({ open, onClose, onCreated }) {
  const [f, setF] = useState({ name: '', phone: '', email: '', propertyId: '', source: 'phone', budget: '', message: '' });
  const props = useLoad(() => (open ? app.get('/properties', { limit: 100 }) : Promise.resolve(null)), [open]);
  const a = useAction();
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const save = async () => {
    const r = await a.run(() => app.post('/leads', { ...f, propertyId: f.propertyId || null }));
    if (r) onCreated(r.data.id);
  };
  return (
    <Modal open={open} onClose={onClose} title="Add a lead"
      footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={a.busy}>{a.busy && <Spinner />} Add lead</button></>}>
      <div className="space-y-4">
        {a.error && <Alert>{a.error}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="ln" label="Name" error={a.fields.name}><TextInput id="ln" value={f.name} onChange={(e) => set('name')(e.target.value)} error={a.fields.name} /></Field>
          <Field id="lp" label="Mobile" error={a.fields.phone}><TextInput id="lp" type="tel" value={f.phone} onChange={(e) => set('phone')(e.target.value)} error={a.fields.phone} /></Field>
        </div>
        <Field id="le" label="Email (optional)" error={a.fields.email}><TextInput id="le" type="email" value={f.email} onChange={(e) => set('email')(e.target.value)} error={a.fields.email} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="lprop" label="Property" error={a.fields.propertyId}>
            <Select id="lprop" value={f.propertyId} onChange={set('propertyId')} options={[{ value: '', label: 'Not linked' }, ...(props.data?.data || []).filter((p) => p.canEdit).map((p) => ({ value: p.id, label: p.title }))]} />
          </Field>
          <Field id="lsrc" label="Source">
            <Select id="lsrc" value={f.source} onChange={set('source')} options={['phone', 'walk_in', 'referral', 'social', 'other'].map((s) => ({ value: s, label: sourceLabel(s) }))} />
          </Field>
        </div>
        <Field id="lb" label="Budget (optional)"><TextInput id="lb" value={f.budget} onChange={(e) => set('budget')(e.target.value)} placeholder="e.g. 80 L – 1 Cr" /></Field>
        <Field id="lm" label="Notes"><TextArea id="lm" value={f.message} onChange={(e) => set('message')(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}

function Board({ filters, onError }) {
  const { data, error, loading, reload, setData } = useLoad(() => app.get('/leads/board', filters), [JSON.stringify(filters)]);
  const [drag, setDrag] = useState(null);
  const move = async (leadId, stage) => {
    const prev = data;
    const lead = data.data.flatMap((c) => c.leads).find((l) => l.id === leadId);
    if (!lead || lead.stage === stage) return;
    setData({ ...data, data: data.data.map((c) => ({ ...c, leads: c.stage === stage ? [{ ...lead, stage }, ...c.leads] : c.leads.filter((l) => l.id !== leadId) })) });
    try {
      await app.patch(`/leads/${leadId}`, { stage });
    } catch (e) {
      setData(prev);
      onError(e.message);
    }
  };
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6">
      <div className="flex min-w-max gap-3">
        {data.data.map((col) => (
          <div key={col.stage} className="w-64 shrink-0 rounded-2xl bg-slate-100/70 p-2"
            onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag) move(drag, col.stage); setDrag(null); }}>
            <div className="flex items-center justify-between px-2 py-1.5">
              <Badge tone={stageTone(col.stage)}>{col.label}</Badge>
              <span className="text-xs font-semibold text-muted">{col.leads.length}</span>
            </div>
            <ul className="mt-1 min-h-[60px] space-y-2">
              {col.leads.map((l) => (
                <li key={l.id} draggable onDragStart={() => setDrag(l.id)} className="cursor-grab rounded-xl bg-white p-3 shadow-card ring-1 ring-slate-200/70 active:cursor-grabbing">
                  <Link to={`/leads/${l.id}`} className="font-semibold text-heading hover:text-primary">{l.name}</Link> <ScoreBadge lead={l} />
                  <div className="mt-1.5 flex items-center gap-2">
                    {l.propertyId && <PropertyThumb url={l.propertyCover} className="h-9 w-12" />}
                    <p className="min-w-0 truncate text-xs text-muted">{l.propertyTitle || l.projectName || 'No property'}</p>
                  </div>
                  {l.nextDueAt && <p className={`mt-1.5 flex items-center gap-1 text-[11px] ${toDate(l.nextDueAt) < new Date() ? 'font-semibold text-danger' : 'text-muted'}`}><AlarmClock className="h-3 w-3" /> {fmtDateTime(l.nextDueAt)}</p>}
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[11px] text-muted">{timeAgo(l.updatedAt)}</span>
                    <select aria-label={`Stage for ${l.name}`} className="rounded-lg border border-slate-200 px-1 py-0.5 text-[11px] sm:hidden" value={l.stage} onChange={(e) => move(l.id, e.target.value)}>
                      {STAGES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {data.truncated && <p className="mt-2 text-xs text-muted">Showing the 500 most recent leads. Use the list view to see older ones.</p>}
    </div>
  );
}

export default function LeadsList() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const view = params.get('view') || 'list';
  const stage = params.get('stage') || '';
  const assigned = params.get('assigned') || '';
  const propertyId = params.get('propertyId') || '';
  const projectId = params.get('projectId') || '';
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [err, setErr] = useState('');
  const download = async () => {
    const r = await fetch(`${API_BASE}/app/leads-export.csv`, { credentials: 'include', headers: { 'X-HQ-Client': '1' } }).catch(() => null);
    if (!r?.ok) return setErr((await r?.json().catch(() => null))?.error || 'Could not download the file.');
    const url = URL.createObjectURL(await r.blob());
    Object.assign(document.createElement('a'), { href: url, download: 'leads.csv' }).click();
    return setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  const setParam = (k, v) => setParams((p) => { v ? p.set(k, v) : p.delete(k); return p; }, { replace: true });
  const filters = { stage: view === 'list' ? stage : '', assigned, propertyId, projectId, q: search };
  const list = useLoad(() => (view === 'list' ? app.get('/leads', { ...filters, page, limit: 25 }) : Promise.resolve(null)), [view, stage, assigned, propertyId, projectId, search, page]);

  return (
    <div>
      <PageHeader
        title="Leads"
        subtitle="Enquiries for your listings and projects. Only you and people you assign can see them."
        actions={
          <>
            <div className="flex rounded-xl bg-white p-1 ring-1 ring-slate-200">
              <button className={`rounded-lg px-2.5 py-1.5 ${view === 'list' ? 'bg-primary text-white' : 'text-muted'}`} onClick={() => setParam('view', '')} aria-label="List view" aria-pressed={view === 'list'}><LayoutList className="h-4 w-4" /></button>
              <button className={`rounded-lg px-2.5 py-1.5 ${view === 'board' ? 'bg-primary text-white' : 'text-muted'}`} onClick={() => setParam('view', 'board')} aria-label="Pipeline board" aria-pressed={view === 'board'}><Columns3 className="h-4 w-4" /></button>
            </div>
            <button className="btn-outline" onClick={download}><Download className="h-4 w-4" /> CSV</button>
            <button className="btn-primary" onClick={() => setAdding(true)}><Plus className="h-4 w-4" /> Add lead</button>
          </>
        }
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <form className="relative flex-1" onSubmit={(e) => { e.preventDefault(); setSearch(q); setPage(1); }}>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input className="input pl-10" placeholder="Search name, phone or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search leads" />
        </form>
        {view === 'list' && (
          <Select className="sm:w-48" value={stage} onChange={(v) => { setParam('stage', v); setPage(1); }} options={[{ value: '', label: 'All stages' }, ...STAGES]} aria-label="Stage" />
        )}
        <Select className="sm:w-48" value={assigned} onChange={(v) => { setParam('assigned', v); setPage(1); }} options={[{ value: '', label: 'Everyone' }, { value: 'me', label: 'Assigned to me' }, { value: 'unassigned', label: 'Unassigned' }]} aria-label="Assigned" />
      </div>
      <FollowUpBar />
      {propertyId && <div className="mb-3 flex items-center gap-2 text-sm"><Badge tone="purple">Filtered by one property</Badge><button className="text-primary" onClick={() => setParam('propertyId', '')}>Clear</button></div>}
      {err && <div className="mb-3"><Alert>{err}</Alert></div>}

      {view === 'board' ? (
        <Board filters={filters} onError={setErr} />
      ) : (
        <div className="card overflow-hidden">
          {list.loading && !list.data ? (
            <Loading />
          ) : list.error ? (
            <div className="p-5"><ErrorBox error={list.error} onRetry={list.reload} /></div>
          ) : !list.data.data.length ? (
            <Empty Icon={Users2} title="No leads yet">When someone enquires about your live listings, they appear here instantly.</Empty>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-muted">
                    <tr><th className="px-5 py-3">Lead</th><th className="px-3 py-3">Interested in</th><th className="px-3 py-3">Stage</th><th className="hidden px-3 py-3 lg:table-cell">Next follow-up</th><th className="hidden px-3 py-3 md:table-cell">Assigned</th><th className="hidden px-3 py-3 md:table-cell">Updated</th><th className="px-3 py-3"><span className="sr-only">Contact</span></th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {list.data.data.map((l) => (
                      <tr key={l.id} className="cursor-pointer hover:bg-primary-light/30" onClick={() => navigate(`/leads/${l.id}`)}>
                        <td className="px-5 py-3">
                          <Link to={`/leads/${l.id}`} className="font-semibold text-heading hover:text-primary" onClick={(e) => e.stopPropagation()}>{l.name}</Link>
                          <p className="text-xs text-muted">{sourceLabel(l.source)}{l.fromPartner ? ' · via partner' : ''}</p>
                        </td>
                        <td className="max-w-[300px] px-3 py-3">
                          {l.propertyId ? (
                            <div className="flex items-center gap-3">
                              <PropertyThumb url={l.propertyCover} />
                              <div className="min-w-0">
                                <p className="truncate font-medium text-heading">{l.propertyTitle}</p>
                                {l.propertyPlace && <p className="flex items-center gap-1 truncate text-xs text-muted"><MapPin className="h-3 w-3 shrink-0" />{l.propertyPlace}</p>}
                                {l.propertyPrice ? <p className="text-xs font-semibold text-heading">{priceText({ price: l.propertyPrice, purpose: l.propertyPurpose })}</p> : null}
                              </div>
                            </div>
                          ) : (
                            <span className="flex items-center gap-1.5 truncate text-body">{l.projectName ? <HardHat className="h-3.5 w-3.5 shrink-0 text-muted" /> : <Building className="h-3.5 w-3.5 shrink-0 text-muted" />}<span className="truncate">{l.projectName || '—'}</span></span>
                          )}
                        </td>
                        <td className="space-x-1 px-3 py-3"><Badge tone={stageTone(l.stage)}>{l.stageLabel}</Badge><ScoreBadge lead={l} /></td>
                        <td className="hidden px-3 py-3 lg:table-cell">
                          {l.nextDueAt ? (
                            <span className={`inline-flex items-center gap-1 text-xs ${toDate(l.nextDueAt) < new Date() ? 'font-semibold text-danger' : 'text-body'}`}><AlarmClock className="h-3.5 w-3.5" />{fmtDateTime(l.nextDueAt)}</span>
                          ) : <span className="text-xs text-muted">Not planned</span>}
                        </td>
                        <td className="hidden px-3 py-3 text-body md:table-cell">{l.assignedName || <span className="text-warning">Unassigned</span>}</td>
                        <td className="hidden px-3 py-3 text-muted md:table-cell">{timeAgo(l.updatedAt)}</td>
                        <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                          <div className="flex justify-end gap-1">
                            <a href={telLink(l.phone)} className="rounded-lg p-2 text-primary hover:bg-primary-light" aria-label={`Call ${l.name}`}><Phone className="h-4 w-4" /></a>
                            <a href={waLink(l.phone)} target="_blank" rel="noreferrer" className="rounded-lg p-2 text-success hover:bg-success/10" aria-label={`WhatsApp ${l.name}`}><MessageCircle className="h-4 w-4" /></a>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={page} total={list.data.total} limit={list.data.limit} onChange={setPage} />
            </>
          )}
        </div>
      )}
      <AddLead open={adding} onClose={() => setAdding(false)} onCreated={(id) => navigate(`/leads/${id}`)} />
    </div>
  );
}
