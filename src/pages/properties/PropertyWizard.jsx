// Dashboard page around the shared listing form (src/listing-form).
import { useCallback, useEffect, useState } from 'react';
import { Modal } from '../../components/kit';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { app, fileUrl, request, uploadFile } from '../../lib/api';
import { publicUrl } from '../../lib/listing';
import PromotePopup from '../../components/PromotePopup';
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
  describe: (id) => app.post(`/properties/${id}/describe`).then((r) => r.data),
  places: (path) => request(`/public/india/places/${path}`).then((r) => r.data),
  fileUrl,
  publicUrl,
};

export default function PropertyWizard() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { account, refresh } = useAuth();
  const [submitted, setSubmitted] = useState(false);
  const [offer, setOffer] = useState(null);
  // The listing is saved. The server says if a package is worth suggesting.
  const finished = async (action) => {
    if (action !== 'submit') return;
    const r = await app.post(`/properties/${id}/recommend`).catch(() => null);
    if (r?.data) setOffer(r.data);
    else setSubmitted(true);
  };
  const toList = useCallback(() => navigate('/properties', { replace: true }), [navigate]);
  const companies = account.organizations || [];
  const defaultOrgId = ['agency', 'developer'].some((r) => account.roles.includes(r)) ? companies[0]?.id || '' : '';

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
        onCreated={(newId, step) => {
          navigate(`/properties/${newId}?step=${step}`, { replace: true });
          // A first listing adds the Owner role: show the new menu items.
          if (!account.roles.includes('owner')) refresh();
        }}
        companies={companies}
        defaultOrgId={defaultOrgId}
        defaultContact={account ? { name: account.name, phone: account.phone } : null}
        onFinished={finished}
      />
      {offer && <PromotePopup first={offer} onDone={toList} />}
      <SubmittedPopup open={submitted} onDone={toList} />
    </div>
  );
}

// After "Submit for review": confirm it, then go back to My properties.
const REDIRECT_SECONDS = 4;
function SubmittedPopup({ open, onDone }) {
  const [left, setLeft] = useState(REDIRECT_SECONDS);
  useEffect(() => {
    if (!open) return undefined;
    setLeft(REDIRECT_SECONDS);
    const t = setInterval(() => setLeft((n) => n - 1), 1000);
    const go = setTimeout(onDone, REDIRECT_SECONDS * 1000);
    return () => { clearInterval(t); clearTimeout(go); };
  }, [open, onDone]);
  return (
    <Modal
      open={open}
      onClose={onDone}
      title="Listing submitted"
      footer={<button className="btn-primary" onClick={onDone}>Go to My properties</button>}
    >
      <div className="text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-9 w-9" />
        </span>
        <p className="mt-4 text-lg font-bold text-heading">Thank you! Your property is sent for review.</p>
        <p className="mt-1 text-sm text-body">Our team usually checks it within one working day. You will get a notification when it goes live.</p>
        <p className="mt-4 text-xs text-muted" aria-live="polite">Taking you to My properties in {Math.max(left, 0)}s…</p>
      </div>
    </Modal>
  );
}
