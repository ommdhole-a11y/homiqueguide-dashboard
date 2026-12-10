import { useState } from 'react';
import { UserPlus, Copy, Trash2, Building2, Save, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { app } from '../../lib/api';
import { fmtDate, inr } from '../../lib/format';
import { PageHeader, Card, Badge, Loading, ErrorBox, useLoad, useAction, Modal, Select, Tabs, TextArea, Empty } from '../../components/kit';
import { Alert, Field, TextInput, Spinner } from '../../components/ui';

const ROLE_TONE = { owner: 'purple', admin: 'blue', manager: 'amber', agent: 'gray' };
const ROUTING = [
  { value: 'listing_owner', label: 'To the member who listed the property' },
  { value: 'round_robin', label: 'Round robin across agents and managers' },
  { value: 'manual', label: 'Unassigned — a manager assigns each lead' },
];

function Invite({ org, myRole, open, onClose, onDone }) {
  const [f, setF] = useState({ email: '', phone: '', role: 'agent' });
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const a = useAction();
  const close = () => { setResult(null); setF({ email: '', phone: '', role: 'agent' }); onClose(); };
  return (
    <Modal open={open} onClose={close} title="Invite a team member"
      footer={result ? <button className="btn-primary" onClick={close}>Done</button> : <><button className="btn-outline" onClick={close}>Cancel</button><button className="btn-primary" disabled={a.busy} onClick={async () => { const r = await a.run(() => app.post(`/organizations/${org.id}/invitations`, f)); if (r) { setResult(r.data); onDone(); } }}>{a.busy && <Spinner />} Send invite</button></>}>
      {result ? (
        <div className="space-y-3">
          <Alert tone="success">{result.emailed ? 'Invitation emailed.' : 'Invitation created.'} Share this link with them (it works for {result.expiresInDays} days and only for the email or mobile you entered):</Alert>
          <div className="flex gap-2">
            <input className="input text-xs" readOnly value={result.link} aria-label="Invitation link" onFocus={(e) => e.target.select()} />
            <button className="btn-outline" onClick={() => { navigator.clipboard?.writeText(result.link); setCopied(true); }}>{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}</button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {a.error && <Alert>{a.error}</Alert>}
          <Field id="ie" label="Email" error={a.fields.email}><TextInput id="ie" type="email" value={f.email} onChange={(e) => setF((s) => ({ ...s, email: e.target.value }))} error={a.fields.email} /></Field>
          <Field id="ip" label="or mobile number" error={a.fields.phone}><TextInput id="ip" type="tel" value={f.phone} onChange={(e) => setF((s) => ({ ...s, phone: e.target.value }))} error={a.fields.phone} /></Field>
          <Field id="ir" label="Role" error={a.fields.role} hint="Agents see only leads assigned to them. Managers see all company leads and can assign them.">
            <Select id="ir" value={f.role} onChange={(v) => setF((s) => ({ ...s, role: v }))} options={[{ value: 'agent', label: org.type === 'developer' ? 'Sales executive' : 'Agent' }, { value: 'manager', label: 'Manager' }, ...(myRole === 'owner' ? [{ value: 'admin', label: 'Admin' }] : [])]} />
          </Field>
        </div>
      )}
    </Modal>
  );
}

function CompanyProfile({ org, canEdit, onSaved }) {
  const [f, setF] = useState(org);
  const a = useAction();
  const [ok, setOk] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  return (
    <Card title="Company profile" subtitle={org.verified ? 'Verified company' : 'Not verified yet — request verification under Settings'}>
      <fieldset disabled={!canEdit || a.busy} className="space-y-4">
        {a.error && <Alert>{a.error}</Alert>}
        {ok && <Alert tone="success">Saved.</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="cn" label="Company name" error={a.fields.name}><TextInput id="cn" value={f.name} onChange={set('name')} error={a.fields.name} /></Field>
          <Field id="cw" label="Website" error={a.fields.website}><TextInput id="cw" value={f.website} onChange={set('website')} placeholder="https://" error={a.fields.website} /></Field>
          <Field id="cr" label="RERA number"><TextInput id="cr" value={f.reraNumber} onChange={set('reraNumber')} /></Field>
          <Field id="cg" label="GST number" error={a.fields.gstNumber}><TextInput id="cg" value={f.gstNumber} onChange={set('gstNumber')} error={a.fields.gstNumber} /></Field>
          <Field id="cc" label="City"><TextInput id="cc" value={f.city} onChange={set('city')} /></Field>
          <Field id="ca" label="Office address"><TextInput id="ca" value={f.address} onChange={set('address')} /></Field>
        </div>
        <Field id="cab" label="About"><TextArea id="cab" value={f.about} onChange={set('about')} maxLength={2000} /></Field>
        {canEdit && <button className="btn-primary" onClick={async () => { setOk(false); const r = await a.run(() => app.patch(`/organizations/${org.id}`, f)); if (r) { setOk(true); onSaved(); } }}>{a.busy ? <Spinner /> : <Save className="h-4 w-4" />} Save</button>}
        {canEdit && org.verified && <p className="text-xs text-muted">Changing the name or RERA number removes the verified badge until it is checked again.</p>}
      </fieldset>
    </Card>
  );
}

function Performance({ org }) {
  const [days, setDays] = useState(30);
  const perf = useLoad(() => app.get(`/organizations/${org.id}/performance`, { days }).then((r) => r.data), [org.id, days]);
  const deals = useLoad(() => app.get(`/organizations/${org.id}/deals`).then((r) => r.data), [org.id]);
  return (
    <div className="space-y-5">
      <Tabs tabs={[{ value: 7, label: '7 days' }, { value: 30, label: '30 days' }, { value: 90, label: '90 days' }, { value: 3650, label: 'All time' }]} value={days} onChange={setDays} />
      <Card title="Team performance" subtitle={perf.data ? `${perf.data.unassigned} open leads are unassigned` : ''} padded={false}>
        {perf.loading && !perf.data ? <Loading /> : perf.error ? <div className="p-5"><ErrorBox error={perf.error} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-muted"><tr><th className="px-5 py-2.5">Member</th><th className="px-3 py-2.5 text-right">Leads</th><th className="px-3 py-2.5 text-right">Contacted</th><th className="px-3 py-2.5 text-right">Visits done</th><th className="px-3 py-2.5 text-right">Won</th><th className="px-3 py-2.5 text-right">Conversion</th><th className="px-3 py-2.5 text-right">Overdue</th><th className="px-5 py-2.5 text-right">Brokerage</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {perf.data.members.map((m) => (
                  <tr key={m.id}><td className="px-5 py-2.5 font-medium text-heading">{m.name}</td><td className="px-3 py-2.5 text-right">{m.leads}</td><td className="px-3 py-2.5 text-right">{m.contacted}</td><td className="px-3 py-2.5 text-right">{m.visits}</td><td className="px-3 py-2.5 text-right font-semibold">{m.won}</td><td className="px-3 py-2.5 text-right">{m.conversion}%</td><td className={`px-3 py-2.5 text-right ${m.overdue ? 'font-semibold text-danger' : ''}`}>{m.overdue}</td><td className="px-5 py-2.5 text-right">{inr(m.brokerage)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <Card title="Closed deals and brokerage" subtitle={deals.data ? `Total ${inr(deals.data.totals.brokerage)} · received ${inr(deals.data.totals.received)}` : ''} padded={false}>
        {deals.loading && !deals.data ? <Loading /> : !deals.data?.deals.length ? <Empty title="No closed deals yet">Record a deal from a lead's page.</Empty> : (
          <ul className="divide-y divide-slate-100">
            {deals.data.deals.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                <div className="min-w-0 flex-1"><p className="font-medium text-heading">{d.lead_name} · {d.property_title || '—'}</p><p className="text-xs text-muted">{d.agent_name} · {fmtDate(d.closed_at)} · deal {inr(d.deal_value)}</p></div>
                <span className="font-semibold">{inr(d.brokerage)}</span>
                <Select className="w-36 py-1.5 text-sm" value={d.status} onChange={async (v) => { await app.patch(`/organizations/${org.id}/deals/${d.id}`, { status: v }).catch(() => {}); deals.reload(); }} options={[{ value: 'pending', label: 'Pending' }, { value: 'received', label: 'Received' }]} aria-label="Brokerage status" />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default function Team() {
  const { account, refresh } = useAuth();
  const orgs = account.organizations || [];
  const [orgId, setOrgId] = useState(orgs[0]?.id);
  const [tab, setTab] = useState('members');
  const [inviting, setInviting] = useState(false);
  const [removing, setRemoving] = useState(null);
  const a = useAction();
  const { data, error, loading, reload } = useLoad(() => (orgId ? app.get(`/organizations/${orgId}`).then((r) => r.data) : Promise.resolve(null)), [orgId]);

  if (!orgs.length) return <div className="card"><Empty Icon={Building2} title="You are not part of a company">Create an agency or developer company from Profile & roles, or accept an invitation.</Empty></div>;
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const { organization: org, myRole, members, invitations } = data;
  const isAdmin = ['owner', 'admin'].includes(myRole);
  const isManager = isAdmin || myRole === 'manager';

  return (
    <div>
      <PageHeader
        title={org.name}
        subtitle={`${org.type === 'developer' ? 'Developer' : 'Agency'} · your role: ${myRole}`}
        actions={<>
          {orgs.length > 1 && <Select value={orgId} onChange={setOrgId} options={orgs.map((o) => ({ value: o.id, label: o.name }))} aria-label="Company" />}
          {isAdmin && <button className="btn-primary" onClick={() => setInviting(true)}><UserPlus className="h-4 w-4" /> Invite member</button>}
        </>}
      />
      <Tabs tabs={[{ value: 'members', label: 'Members', count: members.length }, ...(isManager ? [{ value: 'performance', label: 'Performance' }] : []), { value: 'company', label: 'Company profile' }]} value={tab} onChange={setTab} />
      {a.error && <div className="mb-3"><Alert>{a.error}</Alert></div>}

      {tab === 'members' && (
        <div className="space-y-5">
          <Card padded={false}>
            <ul className="divide-y divide-slate-100">
              {members.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-heading">{m.name}{m.id === account.id && <span className="font-normal text-muted"> (you)</span>}</p>
                    {(m.email || m.phone) && <p className="text-xs text-muted">{[m.email, m.phone].filter(Boolean).join(' · ')}</p>}
                  </div>
                  {isAdmin && m.role !== 'owner' && m.id !== account.id && !(m.role === 'admin' && myRole !== 'owner') ? (
                    <>
                      <Select className="w-36 py-1.5 text-sm" value={m.role} onChange={(v) => a.run(() => app.patch(`/organizations/${org.id}/members/${m.id}`, { role: v })).then(reload)}
                        options={[{ value: 'agent', label: 'Agent' }, { value: 'manager', label: 'Manager' }, ...(myRole === 'owner' ? [{ value: 'admin', label: 'Admin' }] : [])]} aria-label={`Role of ${m.name}`} />
                      <button className="rounded-lg p-2 text-danger hover:bg-danger/5" onClick={() => setRemoving(m)} aria-label={`Remove ${m.name}`}><Trash2 className="h-4 w-4" /></button>
                    </>
                  ) : <Badge tone={ROLE_TONE[m.role]}>{m.role}</Badge>}
                </li>
              ))}
            </ul>
          </Card>
          {isAdmin && invitations.length > 0 && (
            <Card title="Pending invitations" padded={false}>
              <ul className="divide-y divide-slate-100">
                {invitations.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                    <span className="flex-1 text-heading">{i.email || i.phone}</span><Badge>{i.role}</Badge><span className="text-xs text-muted">expires {fmtDate(i.expiresAt)}</span>
                    <button className="text-danger" onClick={() => a.run(() => app.del(`/organizations/${org.id}/invitations/${i.id}`)).then(reload)}>Revoke</button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {isManager && (
            <Card title="Lead routing" subtitle="Who gets new enquiries on company listings">
              <Select value={org.leadRouting} disabled={!isAdmin} onChange={(v) => a.run(() => app.patch(`/organizations/${org.id}`, { leadRouting: v })).then(reload)} options={ROUTING} aria-label="Lead routing" />
              {!isAdmin && <p className="mt-2 text-xs text-muted">Only owners and admins can change this.</p>}
            </Card>
          )}
          {myRole !== 'owner' && (
            <button className="btn-danger" onClick={async () => { if (await a.run(() => app.post(`/organizations/${org.id}/leave`))) { await refresh(); } }}>Leave this company</button>
          )}
        </div>
      )}
      {tab === 'performance' && isManager && <Performance org={org} />}
      {tab === 'company' && <CompanyProfile org={org} canEdit={isAdmin} onSaved={() => { reload(); refresh(); }} />}

      <Invite org={org} myRole={myRole} open={inviting} onClose={() => setInviting(false)} onDone={reload} />
      <Modal open={Boolean(removing)} onClose={() => setRemoving(null)} title={`Remove ${removing?.name || ''}?`}
        footer={<><button className="btn-outline" onClick={() => setRemoving(null)}>Cancel</button><button className="btn-danger" onClick={async () => { await a.run(() => app.del(`/organizations/${org.id}/members/${removing.id}`)); setRemoving(null); reload(); }}>Remove</button></>}>
        <p className="text-sm text-body">They lose access to company listings and leads. Their open leads become unassigned so a manager can reassign them.</p>
      </Modal>
    </div>
  );
}
