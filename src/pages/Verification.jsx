import { useState } from 'react';
import { BadgeCheck, Upload, FileText } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { app, uploadFile, fileUrl } from '../lib/api';
import { fmtDate } from '../lib/format';
import { PageHeader, Card, Badge, Loading, useLoad, useAction, Select } from '../components/kit';
import { Alert, Field, TextInput, Spinner } from '../components/ui';

const TONE = { pending: 'amber', approved: 'green', rejected: 'red' };

export default function Verification() {
  const { account } = useAuth();
  const adminOrgs = account.organizations.filter((o) => ['owner', 'admin'].includes(o.role));
  const [f, setF] = useState({ organizationId: '', reraNumber: account.profile.reraNumber || '', reraState: '', documentUrl: '' });
  const [viewUrl, setViewUrl] = useState(''); // opens the private file for a short time
  const [uploading, setUploading] = useState(false);
  const [ok, setOk] = useState(false);
  const a = useAction();
  const list = useLoad(() => app.get('/verification').then((r) => r.data), []);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e?.target ? e.target.value : e }));

  const upload = async (file) => {
    if (!file) return;
    setUploading(true);
    a.setError('');
    try {
      const r = await uploadFile(file);
      setF((s) => ({ ...s, documentUrl: r.url }));
      setViewUrl(r.viewUrl || r.url);
    } catch (e) {
      a.setError(e.message);
    } finally {
      setUploading(false);
    }
  };
  const submit = async () => {
    setOk(false);
    if (await a.run(() => app.post('/verification', { ...f, organizationId: f.organizationId || null }))) {
      setOk(true);
      list.reload();
    }
  };

  const verifiedNames = [account.verified && 'Your profile', ...account.organizations.filter((o) => o.verified).map((o) => o.name)].filter(Boolean);

  return (
    <div className="space-y-5">
      <PageHeader title="Verification" subtitle="Our team checks your RERA registration and adds a verified badge to your profile and listings." />
      {verifiedNames.length > 0 && <Alert tone="success"><BadgeCheck className="mr-1 inline h-4 w-4" /> Verified: {verifiedNames.join(', ')}</Alert>}
      <Card title="Request verification">
        <div className="space-y-4">
          {a.error && <Alert>{a.error}</Alert>}
          {ok && <Alert tone="success">Request sent. You will get a notification when it is reviewed.</Alert>}
          {adminOrgs.length > 0 && (
            <Field id="vo" label="Verify">
              <Select id="vo" value={f.organizationId} onChange={set('organizationId')} options={[{ value: '', label: 'Me (personal profile)' }, ...adminOrgs.map((o) => ({ value: o.id, label: o.name }))]} />
            </Field>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="vr" label="RERA registration number" error={a.fields.reraNumber}><TextInput id="vr" value={f.reraNumber} onChange={set('reraNumber')} error={a.fields.reraNumber} /></Field>
            <Field id="vs" label="State"><TextInput id="vs" value={f.reraState} onChange={set('reraState')} placeholder="e.g. Maharashtra" /></Field>
          </div>
          <Field id="vd" label="RERA certificate (PDF or image, optional)">
            <div className="flex flex-wrap items-center gap-3">
              <label className="btn-outline cursor-pointer">
                {uploading ? <Spinner /> : <Upload className="h-4 w-4" />} {f.documentUrl ? 'Replace file' : 'Upload file'}
                <input id="vd" type="file" accept="application/pdf,image/*" className="sr-only" onChange={(e) => upload(e.target.files[0])} />
              </label>
              {f.documentUrl && <a href={fileUrl(viewUrl)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-primary"><FileText className="h-4 w-4" /> Uploaded</a>}
            </div>
          </Field>
          <button className="btn-primary" disabled={a.busy || uploading} onClick={submit}>{a.busy && <Spinner />} Send for review</button>
        </div>
      </Card>
      <Card title="Your requests" padded={false}>
        {list.loading && !list.data ? <Loading /> : !list.data?.length ? <p className="p-5 text-sm text-muted">No requests yet.</p> : (
          <ul className="divide-y divide-slate-100">
            {list.data.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-heading">RERA {r.details.reraNumber}{r.organization_id ? ` · ${account.organizations.find((o) => o.id === r.organization_id)?.name || 'Company'}` : ''}</p>
                  <p className="text-xs text-muted">Sent {fmtDate(r.created_at)}{r.review_note ? ` · ${r.review_note}` : ''}</p>
                </div>
                <Badge tone={TONE[r.status]}>{r.status}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
