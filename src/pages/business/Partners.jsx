import { useState } from 'react';
import { UserPlus, Trash2, Handshake } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { app } from '../../lib/api';
import { inr, fmtDate } from '../../lib/format';
import { PageHeader, Card, Badge, Empty, Loading, useLoad, useAction, Tabs, Modal, Select } from '../../components/kit';
import { Alert, Field, TextInput, Spinner } from '../../components/ui';

const TONE = { pending: 'amber', approved: 'blue', paid: 'green', cancelled: 'gray' };

export default function Partners() {
  const { account } = useAuth();
  const org = account.organizations.find((o) => o.type === 'developer');
  const isAdmin = ['owner', 'admin'].includes(org.role);
  const [tab, setTab] = useState('partners');
  const [adding, setAdding] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const a = useAction();
  const partners = useLoad(() => app.get(`/organizations/${org.id}/partners`).then((r) => r.data), [org.id]);
  const comms = useLoad(() => app.get(`/organizations/${org.id}/commissions`).then((r) => r.data), [org.id]);

  const add = async () => {
    if (await a.run(() => app.post(`/organizations/${org.id}/partners`, { identifier }))) {
      setAdding(false);
      setIdentifier('');
      partners.reload();
    }
  };

  return (
    <div>
      <PageHeader
        title="Channel partners"
        subtitle="Partners register buyers for your projects. A commission is created when you book a unit from their lead."
        actions={isAdmin && <button className="btn-primary" onClick={() => setAdding(true)}><UserPlus className="h-4 w-4" /> Add partner</button>}
      />
      <Tabs
        tabs={[{ value: 'partners', label: 'Partners', count: partners.data?.length }, { value: 'commissions', label: 'Commissions', count: comms.data?.length }]}
        value={tab}
        onChange={setTab}
      />
      {a.error && !adding && <div className="mb-3"><Alert>{a.error}</Alert></div>}
      {tab === 'partners' && (
        <Card padded={false}>
          {partners.loading && !partners.data ? (
            <Loading />
          ) : !partners.data?.length ? (
            <Empty Icon={Handshake} title="No partners yet">Ask partners to sign up as “Channel Partner”, then add them by email or mobile.</Empty>
          ) : (
            <ul className="divide-y divide-slate-100">
              {partners.data.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-heading">{p.name}</p>
                    <p className="text-xs text-muted">{[p.email, p.phone].filter(Boolean).join(' · ')} · since {fmtDate(p.created_at)}</p>
                  </div>
                  <span className="text-muted">{p.leads} leads · {p.bookings} bookings</span>
                  {isAdmin && (
                    <button className="rounded-lg p-2 text-danger hover:bg-danger/5" aria-label={`Remove ${p.name}`} onClick={async () => { await a.run(() => app.del(`/organizations/${org.id}/partners/${p.id}`)); partners.reload(); }}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
      {tab === 'commissions' && (
        <Card padded={false}>
          {comms.loading && !comms.data ? (
            <Loading />
          ) : !comms.data?.length ? (
            <Empty title="No commissions yet" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {comms.data.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-heading">{c.partner_name} · {inr(c.amount)}</p>
                    <p className="text-xs text-muted">{c.project_name} {c.unit_no || ''} · buyer {c.buyer_name} · booking {inr(c.booking_amount)}</p>
                  </div>
                  {isAdmin && c.status !== 'cancelled' ? (
                    <Select
                      className="w-36 py-1.5 text-sm"
                      value={c.status}
                      onChange={async (v) => { await a.run(() => app.patch(`/organizations/${org.id}/commissions/${c.id}`, { status: v })); comms.reload(); }}
                      options={[{ value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'paid', label: 'Paid' }]}
                      aria-label="Commission status"
                    />
                  ) : (
                    <Badge tone={TONE[c.status]}>{c.status}</Badge>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
      <Modal open={adding} onClose={() => setAdding(false)} title="Add a channel partner"
        footer={<><button className="btn-outline" onClick={() => setAdding(false)}>Cancel</button><button className="btn-primary" disabled={a.busy} onClick={add}>{a.busy && <Spinner />} Add</button></>}>
        <div className="space-y-3">
          {a.error && <Alert>{a.error}</Alert>}
          <Field id="pid" label="Partner's email or mobile" hint="They must already have a Channel Partner account.">
            <TextInput id="pid" value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
