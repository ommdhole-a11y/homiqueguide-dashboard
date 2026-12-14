// Dashboard page around the shared listing form (src/listing-form).
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { app, fileUrl, uploadFile } from '../../lib/api';
import { publicUrl } from '../../lib/listing';
import ListingForm from '../../listing-form/ListingForm';

// Stable object: the form reloads whenever the adapter changes.
const adapter = {
  meta: () => app.get('/properties/meta').then((r) => r.data),
  get: (id) => app.get(`/properties/${id}`).then((r) => r.data),
  create: (body) => app.post('/properties', body).then((r) => r.data),
  update: (id, body) => app.put(`/properties/${id}`, body),
  saveMedia: (id, items) => app.put(`/properties/${id}/media`, { items }),
  submit: (id) => app.post(`/properties/${id}/submit`).then((r) => r.data),
  upload: (file, use, listingId) => uploadFile(file, use, listingId),
  fileUrl,
  publicUrl,
};

export default function PropertyWizard() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { account } = useAuth();
  const companies = account.organizations || [];
  const defaultOrgId = ['agency', 'developer'].includes(account.activeRole) ? companies[0]?.id || '' : '';

  return (
    <div>
      <Link to="/properties" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary">
        <ArrowLeft className="h-4 w-4" /> My properties
      </Link>
      <ListingForm
        adapter={adapter}
        mode="owner"
        id={id}
        step={params.get('step') || 0}
        setStep={(s) => setParams((p) => { p.set('step', String(s)); return p; }, { replace: true })}
        onCreated={(newId, step) => navigate(`/properties/${newId}?step=${step}`, { replace: true })}
        companies={companies}
        defaultOrgId={defaultOrgId}
        defaultContact={account ? { name: account.name, phone: account.phone } : null}
      />
    </div>
  );
}
