import { useState } from 'react';
import { app } from '../../lib/api';
import { Modal, Select, TextArea, useAction } from '../../components/kit';
import { Alert, Field, TextInput, Spinner } from '../../components/ui';

export const PROJECT_STATUS = { upcoming: 'Upcoming', under_construction: 'Under construction', ready: 'Ready to move' };

export function ProjectForm({ open, onClose, orgId, project, onSaved }) {
  const [f, setF] = useState(
    project || { name: '', city: '', locality: '', address: '', reraNumber: '', status: 'under_construction', possessionDate: '', priceFrom: '', priceTo: '', partnerCommissionPct: 0, description: '' }
  );
  const a = useAction();
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e?.target ? e.target.value : e }));
  const save = async () => {
    const body = {
      ...f,
      priceFrom: f.priceFrom === '' || f.priceFrom === null ? null : Number(f.priceFrom),
      priceTo: f.priceTo === '' || f.priceTo === null ? null : Number(f.priceTo),
      partnerCommissionPct: Number(f.partnerCommissionPct || 0),
    };
    const r = await a.run(() => (project ? app.put(`/projects/${project.id}`, body) : app.post(`/organizations/${orgId}/projects`, body)));
    if (r) onSaved(r.data);
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title={project ? 'Edit project' : 'New project'}
      footer={
        <>
          <button className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={a.busy} onClick={save}>{a.busy && <Spinner />} Save</button>
        </>
      }
    >
      <div className="space-y-4">
        {a.error && <Alert>{a.error}</Alert>}
        <Field id="pn" label="Project name" error={a.fields.name}><TextInput id="pn" value={f.name} onChange={set('name')} error={a.fields.name} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="pc" label="City"><TextInput id="pc" value={f.city} onChange={set('city')} /></Field>
          <Field id="pl" label="Locality"><TextInput id="pl" value={f.locality} onChange={set('locality')} /></Field>
          <Field id="pr" label="RERA number"><TextInput id="pr" value={f.reraNumber} onChange={set('reraNumber')} /></Field>
          <Field id="ps" label="Status">
            <Select id="ps" value={f.status} onChange={set('status')} options={Object.entries(PROJECT_STATUS).map(([value, label]) => ({ value, label }))} />
          </Field>
          <Field id="pf" label="Price from (₹)" error={a.fields.priceFrom}><TextInput id="pf" type="number" min="0" value={f.priceFrom ?? ''} onChange={set('priceFrom')} /></Field>
          <Field id="pt" label="Price to (₹)" error={a.fields.priceTo}><TextInput id="pt" type="number" min="0" value={f.priceTo ?? ''} onChange={set('priceTo')} /></Field>
          <Field id="pp" label="Possession (month)"><TextInput id="pp" type="month" value={f.possessionDate} onChange={set('possessionDate')} /></Field>
          <Field id="pcm" label="Channel partner commission (%)" error={a.fields.partnerCommissionPct} hint="Applied to the booking value of partner leads.">
            <TextInput id="pcm" type="number" min="0" max="20" step="0.1" value={f.partnerCommissionPct} onChange={set('partnerCommissionPct')} />
          </Field>
        </div>
        <Field id="pa" label="Site address"><TextInput id="pa" value={f.address} onChange={set('address')} /></Field>
        <Field id="pd" label="Description"><TextArea id="pd" value={f.description} onChange={set('description')} /></Field>
      </div>
    </Modal>
  );
}
