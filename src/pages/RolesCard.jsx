import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Building2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { app } from '../lib/api';
import { ACCOUNT_TYPES, roleLabel } from '../lib/roles';
import { Card, Badge, Modal, useAction } from '../components/kit';
import { Alert, Field, TextInput, Spinner } from '../components/ui';

// Add a personal role (buyer, owner, agent…) or create an agency/developer company.
export default function RolesCard() {
  const { account, setAccount } = useAuth();
  const navigate = useNavigate();
  const [company, setCompany] = useState(null);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const a = useAction();
  const missing = ACCOUNT_TYPES.filter((t) => !account.roles.includes(t.key));
  const ownsType = (type) => account.organizations.some((o) => o.type === type && o.role === 'owner');

  const addRole = async (t) => {
    if (t.company) {
      setCompany(t.key);
      return;
    }
    const r = await a.run(() => app.post('/roles', { role: t.key }));
    if (r) setAccount(r.data);
  };
  const createCompany = async () => {
    const r = await a.run(() => app.post('/organizations', { type: company, name, city }));
    if (r) {
      setAccount(r.data.account);
      setCompany(null);
      navigate('/team');
    }
  };

  return (
    <Card title="How you use HomiqueGuide" subtitle="One account for everything. All your sections show in the menu together, so there is nothing to switch.">
      {a.error && !company && <div className="mb-3"><Alert>{a.error}</Alert></div>}
      <div className="flex flex-wrap gap-2">
        {account.roles.map((r) => <Badge key={r} tone="purple">{roleLabel(r)}</Badge>)}
        {account.organizations.map((o) => <Badge key={o.id} tone="blue"><Building2 className="mr-1 inline h-3 w-3" />{o.name} · {o.role}</Badge>)}
      </div>
      {missing.length > 0 && (
        <>
          <p className="mt-5 text-sm font-semibold text-heading">I am also a…</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {missing.filter((t) => !(t.company && ownsType(t.key))).map((t) => (
              <button key={t.key} className="btn-outline px-3 py-1.5 text-xs" disabled={a.busy} onClick={() => addRole(t)}>
                <Plus className="h-3.5 w-3.5" /> {t.company ? `Create ${t.label.toLowerCase()} company` : t.label}
              </button>
            ))}
          </div>
        </>
      )}
      <Modal open={Boolean(company)} onClose={() => setCompany(null)} title={`Create ${company === 'developer' ? 'a developer' : 'an agency'} company`}
        footer={<><button className="btn-outline" onClick={() => setCompany(null)}>Cancel</button><button className="btn-primary" disabled={a.busy} onClick={createCompany}>{a.busy && <Spinner />} Create</button></>}>
        <div className="space-y-4">
          {a.error && <Alert>{a.error}</Alert>}
          <Field id="cn" label="Company name" error={a.fields.name}><TextInput id="cn" value={name} onChange={(e) => setName(e.target.value)} error={a.fields.name} /></Field>
          <Field id="cc" label="City"><TextInput id="cc" value={city} onChange={(e) => setCity(e.target.value)} /></Field>
          <p className="text-xs text-muted">You become the owner. Invite your team and add RERA details afterwards.</p>
        </div>
      </Modal>
    </Card>
  );
}
