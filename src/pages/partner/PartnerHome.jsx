import { useState } from 'react';
import { HardHat, UserPlus, BadgeCheck } from 'lucide-react';
import { app } from '../../lib/api';
import { inr } from '../../lib/format';
import { PageHeader, Card, Empty, Loading, ErrorBox, useLoad, useAction, Modal, TextArea } from '../../components/kit';
import { Alert, Field, TextInput, Spinner } from '../../components/ui';
import { PROJECT_STATUS } from '../business/projectForm';

const BLANK = { name: '', phone: '', email: '', budget: '', note: '' };

export default function PartnerHome() {
  const { data, error, loading, reload } = useLoad(() => app.get('/partner/developers').then((r) => r.data), []);
  const [project, setProject] = useState(null);
  const [f, setF] = useState(BLANK);
  const [done, setDone] = useState('');
  const a = useAction();
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const register = async () => {
    const r = await a.run(() => app.post('/partner/leads', { ...f, projectId: project.id }));
    if (r) {
      setDone(`${f.name} is registered for ${project.name}. Track them under My registered leads.`);
      setProject(null);
      setF(BLANK);
    }
  };
  return (
    <div>
      <PageHeader
        title="Developer projects"
        subtitle="Register buyers for projects of developers you partner with. The first registration of a buyer for a project is protected for 30 days."
      />
      {done && <div className="mb-4"><Alert tone="success">{done}</Alert></div>}
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorBox error={error} onRetry={reload} />
      ) : !data.length ? (
        <div className="card">
          <Empty Icon={HardHat} title="No developers yet">Share your registered email or mobile with a developer on HomiqueGuide. Once they add you, their projects appear here.</Empty>
        </div>
      ) : (
        data.map((d) => (
          <Card key={d.id} className="mb-5" title={<span className="inline-flex items-center gap-1.5">{d.name} {d.verified && <BadgeCheck className="h-4 w-4 text-success" />}</span>} subtitle={d.city}>
            {!d.projects.length ? (
              <p className="text-sm text-muted">No projects listed yet.</p>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {d.projects.map((p) => (
                  <li key={p.id} className="rounded-2xl border border-slate-200 p-4">
                    <p className="font-semibold text-heading">{p.name}</p>
                    <p className="text-xs text-muted">{[p.locality, p.city].filter(Boolean).join(', ')} · {PROJECT_STATUS[p.status]}</p>
                    {p.priceFrom ? <p className="mt-1 text-sm text-primary">{inr(p.priceFrom)} – {inr(p.priceTo)}</p> : null}
                    <p className="text-xs text-muted">Commission: {p.partnerCommissionPct}% of booking value</p>
                    <button className="btn-primary mt-3 px-3 py-2 text-xs" onClick={() => { setProject(p); setDone(''); }}><UserPlus className="h-4 w-4" /> Register a buyer</button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))
      )}
      <Modal open={Boolean(project)} onClose={() => setProject(null)} title={`Register buyer · ${project?.name || ''}`}
        footer={<><button className="btn-outline" onClick={() => setProject(null)}>Cancel</button><button className="btn-primary" disabled={a.busy} onClick={register}>{a.busy && <Spinner />} Register</button></>}>
        <div className="space-y-4">
          {a.error && <Alert>{a.error}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="rn" label="Buyer name" error={a.fields.name}><TextInput id="rn" value={f.name} onChange={set('name')} error={a.fields.name} /></Field>
            <Field id="rp" label="Buyer mobile" error={a.fields.phone}><TextInput id="rp" type="tel" value={f.phone} onChange={set('phone')} error={a.fields.phone} /></Field>
          </div>
          <Field id="re" label="Email (optional)" error={a.fields.email}><TextInput id="re" type="email" value={f.email} onChange={set('email')} /></Field>
          <Field id="rb" label="Budget (optional)"><TextInput id="rb" value={f.budget} onChange={set('budget')} /></Field>
          <Field id="rno" label="Notes"><TextArea id="rno" value={f.note} onChange={set('note')} /></Field>
          <p className="text-xs text-muted">Register buyers only with their consent. The developer's team will contact them.</p>
        </div>
      </Modal>
    </div>
  );
}
