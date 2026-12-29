import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Phone, MessageCircle, Mail, CalendarPlus, AlarmClock, StickyNote, Trash2, Check, Building, HardHat, Trophy, PhoneCall, MessagesSquare, MapPin, ExternalLink,
} from 'lucide-react';
import { fileUrl, SITE_URL } from '../../lib/api';
import { priceText } from '../../listing-form/options';
import { app } from '../../lib/api';
import { fmtDateTime, timeAgo, telLink, waLink, toLocalInput, fromLocalInput, inr, toDate } from '../../lib/format';
import { Card, Badge, Loading, ErrorBox, Modal, Select, TextArea, useLoad, useAction } from '../../components/kit';
import { Alert, Field, TextInput, Spinner } from '../../components/ui';
import { STAGES, stageTone, sourceLabel } from './LeadsList';

// The listing this lead asked about: photo, title, place and price.
function PropertyCard({ lead }) {
  const cover = lead.propertyCover;
  return (
    <div className="card overflow-hidden">
      <div className="relative aspect-[16/9] max-h-60 w-full bg-slate-100">
        {cover ? (
          <img src={fileUrl(cover)} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full items-center justify-center"><Building className="h-10 w-10 text-slate-300" /></span>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-primary shadow-sm">Enquiry for</span>
      </div>
      <div className="p-4">
        <Link to={`/properties/${lead.propertyId}`} className="font-semibold text-heading hover:text-primary">{lead.propertyTitle}</Link>
        {lead.propertyPlace && <p className="mt-1 flex items-center gap-1 text-sm text-muted"><MapPin className="h-3.5 w-3.5" /> {lead.propertyPlace}</p>}
        {lead.propertyPrice ? <p className="mt-2 text-lg font-extrabold text-heading">{priceText({ price: lead.propertyPrice, purpose: lead.propertyPurpose })}</p> : null}
        <div className="mt-3 flex flex-wrap gap-2">
          <Link to={`/leads?propertyId=${lead.propertyId}`} className="btn-outline text-xs">All leads for this property</Link>
          {lead.propertyLive && lead.propertySlug && <a href={`${SITE_URL}/properties/${lead.propertySlug}`} target="_blank" rel="noreferrer" className="btn-ghost text-xs"><ExternalLink className="h-3.5 w-3.5" /> View live</a>}
        </div>
      </div>
    </div>
  );
}

const KIND = {
  created: ['Lead created', StickyNote],
  note: ['Note', StickyNote],
  call: ['Call', PhoneCall],
  whatsapp: ['WhatsApp', MessageCircle],
  email: ['Email', Mail],
  meeting: ['Meeting', MessagesSquare],
  stage: ['Stage changed', Check],
  assign: ['Assignment', Check],
  visit: ['Site visit', CalendarPlus],
  followup: ['Follow-up', AlarmClock],
  duplicate: ['Enquired again', StickyNote],
  deal: ['Deal', Trophy],
};

// Leads that came with a package can be reported when they are wrong.
function PackageLead({ id }) {
  const { data, reload } = useLoad(() => app.get(`/leads/${id}/package`).then((r) => r.data), [id]);
  const [reason, setReason] = useState('');
  const a = useAction();
  if (!data) return null;
  return (
    <Card title={`${data.package} package lead`}>
      {data.status === 'disputed' && <p className="text-sm">You reported this lead. Our team is checking it.</p>}
      {data.status === 'replaced' && <p className="text-sm">This lead does not count in your package.</p>}
      {data.canReport && <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (await a.run(() => app.post(`/leads/${id}/report`, { reason }))) reload(); }}>
        <p className="text-sm text-body">Wrong number, repeated or not about property? Report it by {fmtDateTime(data.reportUntil)}.</p>
        {a.error && <Alert>{a.error}</Alert>}
        <TextArea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} aria-label="What is wrong with this lead" placeholder="What is wrong?" />
        <button className="btn-outline" disabled={a.busy || reason.trim().length < 5}>Report this lead</button>
      </form>}
      {data.status === 'delivered' && !data.canReport && <p className="text-sm text-body">The time to report this lead is over.</p>}
    </Card>
  );
}

const inHours = (h) => toLocalInput(new Date(Date.now() + h * 3600_000).toISOString());

export default function LeadDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: lead, error, loading, reload } = useLoad(() => app.get(`/leads/${id}`).then((r) => r.data), [id]);
  const [note, setNote] = useState({ kind: 'note', body: '' });
  const [modal, setModal] = useState(null);
  const [visit, setVisit] = useState({ at: inHours(24), notes: '' });
  const [fu, setFu] = useState({ at: inHours(24), note: '' });
  const [deal, setDeal] = useState({ dealValue: '', brokerage: '' });
  const a = useAction();

  if (loading && !lead) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const act = async (fn, close = true) => {
    const r = await a.run(fn);
    if (r !== undefined) {
      if (close) setModal(null);
      reload();
    }
    return r;
  };

  return (
    <div>
      <Link to="/leads" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary"><ArrowLeft className="h-4 w-4" /> Leads</Link>
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight">{lead.name}</h1>
            <Badge tone={stageTone(lead.stage)}>{lead.stageLabel}</Badge>
            {lead.fromPartner && <Badge tone="blue">Channel partner lead</Badge>}
          </div>
          <p className="mt-1 text-sm text-muted">{sourceLabel(lead.source)} · received {fmtDateTime(lead.createdAt)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={telLink(lead.phone)} className="btn-outline"><Phone className="h-4 w-4" /> Call</a>
          <a href={waLink(lead.phone, `Hi ${lead.name}, this is regarding your enquiry${lead.propertyTitle ? ` for ${lead.propertyTitle}` : ''} on HomiqueGuide.`)} target="_blank" rel="noreferrer" className="btn-outline"><MessageCircle className="h-4 w-4 text-success" /> WhatsApp</a>
          {lead.email && <a href={`mailto:${lead.email}`} className="btn-outline"><Mail className="h-4 w-4" /> Email</a>}
        </div>
      </div>
      {a.error && !modal && <div className="mb-4"><Alert>{a.error}</Alert></div>}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card title="Add activity">
            <div className="mb-3 flex flex-wrap gap-1.5">
              {['note', 'call', 'whatsapp', 'email', 'meeting'].map((k) => (
                <button key={k} type="button" onClick={() => setNote((n) => ({ ...n, kind: k }))} aria-pressed={note.kind === k}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${note.kind === k ? 'bg-primary text-white' : 'bg-slate-100 text-body'}`}>{KIND[k][0]}</button>
              ))}
            </div>
            <TextArea value={note.body} onChange={(e) => setNote((n) => ({ ...n, body: e.target.value }))} placeholder={note.kind === 'call' ? 'What did you discuss?' : 'Write a note…'} aria-label="Activity note" maxLength={2000} />
            <div className="mt-3 flex justify-end">
              <button className="btn-primary" disabled={!note.body.trim() || a.busy} onClick={async () => { if (await act(() => app.post(`/leads/${id}/notes`, note), false)) setNote({ kind: 'note', body: '' }); }}>
                {a.busy && <Spinner />} Save
              </button>
            </div>
          </Card>

          <Card title="Timeline" padded={false}>
            <ol className="divide-y divide-slate-100">
              {lead.activities.map((x) => {
                const [label, Icon] = KIND[x.kind] || [x.kind, StickyNote];
                return (
                  <li key={x.id} className="flex gap-3 px-5 py-3.5">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary"><Icon className="h-4 w-4" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm"><span className="font-semibold text-heading">{label}</span>{x.actor && <span className="text-muted"> · {x.actor}</span>}</p>
                      {x.body && <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-body">{x.kind === 'visit' || x.kind === 'followup' ? x.body.replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/, (m) => fmtDateTime(m)) : x.body}</p>}
                      <p className="mt-0.5 text-xs text-muted">{timeAgo(x.created_at)}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </Card>
        </div>

        <div className="space-y-5">
          {lead.propertyId && <PropertyCard lead={lead} />}
          <PackageLead id={id} />
          <Card title="Details">
            <dl className="space-y-3 text-sm">
              <div><dt className="text-muted">Mobile</dt><dd className="font-medium text-heading">{lead.phone}</dd></div>
              {lead.email && <div><dt className="text-muted">Email</dt><dd className="break-all font-medium text-heading">{lead.email}</dd></div>}
              <div>
                <dt className="text-muted">Interested in</dt>
                <dd className="flex items-center gap-1.5 font-medium text-heading">
                  {lead.projectName ? <HardHat className="h-4 w-4 text-muted" /> : <Building className="h-4 w-4 text-muted" />}
                  {lead.propertyId ? <Link to={`/properties/${lead.propertyId}`} className="hover:text-primary">{lead.propertyTitle}</Link> : lead.projectName || '—'}
                </dd>
              </div>
              {lead.message && <div><dt className="text-muted">Message</dt><dd className="whitespace-pre-wrap text-body">{lead.message}</dd></div>}
              <div>
                <dt className="mb-1 text-muted">Stage</dt>
                <dd><Select value={lead.stage} onChange={(v) => act(() => app.patch(`/leads/${id}`, { stage: v }), false)} options={STAGES} aria-label="Stage" /></dd>
              </div>
              <div>
                <dt className="mb-1 text-muted">Budget</dt>
                <dd><TextInput defaultValue={lead.budget} placeholder="e.g. 80 L – 1 Cr" onBlur={(e) => e.target.value !== lead.budget && act(() => app.patch(`/leads/${id}`, { budget: e.target.value }), false)} aria-label="Budget" /></dd>
              </div>
              <div>
                <dt className="mb-1 text-muted">Assigned to</dt>
                <dd>
                  {lead.canManage ? (
                    <Select value={lead.assignedTo || ''} onChange={(v) => act(() => app.post(`/leads/${id}/assign`, { userId: v || null }), false)}
                      options={[{ value: '', label: 'Unassigned' }, ...lead.assignable.map((u) => ({ value: u.id, label: `${u.name} (${u.role})` }))]} aria-label="Assigned to" />
                  ) : (
                    <span className="font-medium text-heading">{lead.assignedName || 'Unassigned'}</span>
                  )}
                </dd>
              </div>
            </dl>
          </Card>

          <Card title="Site visits" actions={<button className="btn-ghost text-sm" onClick={() => setModal('visit')}><CalendarPlus className="h-4 w-4" /> Schedule</button>}>
            {lead.visits.length ? (
              <ul className="space-y-2.5 text-sm">
                {lead.visits.map((v) => (
                  <li key={v.id} className="flex items-center justify-between gap-2">
                    <span className="text-heading">{fmtDateTime(v.scheduledAt)}</span>
                    <Badge tone={{ scheduled: 'purple', completed: 'green', cancelled: 'gray', no_show: 'red' }[v.status]}>{v.status.replace('_', ' ')}</Badge>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted">No visits yet.</p>}
          </Card>

          <Card title="Follow-ups" actions={<button className="btn-ghost text-sm" onClick={() => setModal('followup')}><AlarmClock className="h-4 w-4" /> Add</button>}>
            {lead.followUps.length ? (
              <ul className="space-y-2.5 text-sm">
                {lead.followUps.map((f) => {
                  const overdue = !f.done && toDate(f.dueAt) < new Date();
                  return (
                    <li key={f.id} className="flex items-start gap-2.5">
                      <input type="checkbox" checked={f.done} onChange={(e) => act(() => app.patch(`/follow-ups/${f.id}`, { done: e.target.checked }), false)} className="mt-1 h-4 w-4 accent-[#6633EC]" aria-label="Done" />
                      <div className={f.done ? 'text-muted line-through' : ''}>
                        <p className={overdue ? 'font-semibold text-danger' : 'text-heading'}>{fmtDateTime(f.dueAt)}{overdue ? ' · overdue' : ''}</p>
                        {f.note && <p className="text-body">{f.note}</p>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="text-sm text-muted">Nothing scheduled.</p>}
          </Card>

          <Card title="Deal">
            {lead.deal ? (
              <p className="text-sm text-body">Closed at <strong className="text-heading">{inr(lead.deal.deal_value)}</strong>, brokerage {inr(lead.deal.brokerage)} ({lead.deal.status}).</p>
            ) : (
              <button className="btn-outline w-full" onClick={() => setModal('deal')}><Trophy className="h-4 w-4" /> Record closed deal</button>
            )}
          </Card>

          {lead.canManage && (
            <button className="btn-danger w-full" onClick={() => setModal('delete')}><Trash2 className="h-4 w-4" /> Delete lead</button>
          )}
        </div>
      </div>

      <Modal open={modal === 'visit'} onClose={() => setModal(null)} title="Schedule a site visit"
        footer={<><button className="btn-outline" onClick={() => setModal(null)}>Cancel</button><button className="btn-primary" disabled={a.busy} onClick={() => act(() => app.post(`/leads/${id}/visits`, { scheduledAt: fromLocalInput(visit.at), notes: visit.notes }))}>{a.busy && <Spinner />} Schedule</button></>}>
        <div className="space-y-4">
          {a.error && <Alert>{a.error}</Alert>}
          <Field id="va" label="Date and time" error={a.fields.scheduledAt}><TextInput id="va" type="datetime-local" value={visit.at} onChange={(e) => setVisit((s) => ({ ...s, at: e.target.value }))} /></Field>
          <Field id="vn" label="Notes"><TextArea id="vn" value={visit.notes} onChange={(e) => setVisit((s) => ({ ...s, notes: e.target.value }))} placeholder="Meeting point, keys, who will attend…" /></Field>
          <p className="text-xs text-muted">You will get a reminder two hours before. Let the buyer know by call or WhatsApp.</p>
        </div>
      </Modal>
      <Modal open={modal === 'followup'} onClose={() => setModal(null)} title="Add a follow-up"
        footer={<><button className="btn-outline" onClick={() => setModal(null)}>Cancel</button><button className="btn-primary" disabled={a.busy} onClick={() => act(() => app.post(`/leads/${id}/follow-ups`, { dueAt: fromLocalInput(fu.at), note: fu.note }))}>{a.busy && <Spinner />} Save</button></>}>
        <div className="space-y-4">
          {a.error && <Alert>{a.error}</Alert>}
          <div className="flex flex-wrap gap-2">
            {[['In 1 hour', 1], ['Tomorrow', 24], ['In 3 days', 72], ['Next week', 168]].map(([l, h]) => (
              <button key={l} type="button" className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-body hover:bg-primary-light" onClick={() => setFu((s) => ({ ...s, at: inHours(h) }))}>{l}</button>
            ))}
          </div>
          <Field id="fa" label="When" error={a.fields.dueAt}><TextInput id="fa" type="datetime-local" value={fu.at} onChange={(e) => setFu((s) => ({ ...s, at: e.target.value }))} /></Field>
          <Field id="fn" label="What to do"><TextInput id="fn" value={fu.note} onChange={(e) => setFu((s) => ({ ...s, note: e.target.value }))} placeholder="Send price sheet" maxLength={500} /></Field>
        </div>
      </Modal>
      <Modal open={modal === 'deal'} onClose={() => setModal(null)} title="Record closed deal"
        footer={<><button className="btn-outline" onClick={() => setModal(null)}>Cancel</button><button className="btn-primary" disabled={a.busy} onClick={() => act(() => app.post(`/leads/${id}/deal`, { dealValue: Number(deal.dealValue), brokerage: Number(deal.brokerage || 0) }))}>{a.busy && <Spinner />} Save</button></>}>
        <div className="space-y-4">
          {a.error && <Alert>{a.error}</Alert>}
          <Field id="dv" label="Deal value (₹)"><TextInput id="dv" type="number" min="0" value={deal.dealValue} onChange={(e) => setDeal((s) => ({ ...s, dealValue: e.target.value }))} /></Field>
          <Field id="db" label="Brokerage earned (₹)"><TextInput id="db" type="number" min="0" value={deal.brokerage} onChange={(e) => setDeal((s) => ({ ...s, brokerage: e.target.value }))} /></Field>
          <p className="text-xs text-muted">The lead moves to Won.</p>
        </div>
      </Modal>
      <Modal open={modal === 'delete'} onClose={() => setModal(null)} title="Delete this lead?"
        footer={<><button className="btn-outline" onClick={() => setModal(null)}>Cancel</button><button className="btn-danger" onClick={async () => { if (await a.run(() => app.del(`/leads/${id}`))) navigate('/leads'); }}>Delete</button></>}>
        <p className="text-sm text-body">{lead.name} will be removed from your leads and pipeline.</p>
      </Modal>
    </div>
  );
}
