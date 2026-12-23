import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, ShieldCheck, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { Alert, Field, Logo, Spinner, TextInput, WhatsAppConsent } from '../components/ui';
import { siteReturn, takeNext } from '../lib/returnTo';

// Indian 10-digit mobile (optionally 0 / 91 / +91 in front), or an international number with +.
export function phoneProblem(value) {
  const v = String(value || '').trim();
  const digits = v.replace(/\D/g, '');
  const ok = v.startsWith('+') ? digits.length >= 8 && digits.length <= 15 : /^(?:0|91)?[6-9]\d{9}$/.test(digits);
  return ok ? '' : 'Enter a valid 10-digit mobile number.';
}

// Every account needs a mobile number: buyers get called back on it, and it is the
// number behind Call / WhatsApp on a lister's properties. Google sign-ups and older
// accounts without one see this screen until they add it.
export default function AddPhone({ next = '' }) {
  const { account, setAccount, logout } = useAuth();
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [updates, setUpdates] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const problem = phoneProblem(phone);
    if (problem) return setError(problem);
    setBusy(true);
    setError('');
    try {
      const updated = await api.setPhone(phone, updates);
      const target = next || takeNext();
      const site = siteReturn(target);
      if (site) {
        window.location.replace(site);
        return;
      }
      setAccount(updated);
      if (target && target.startsWith('/') && !target.startsWith('//')) navigate(target, { replace: true });
    } catch (err) {
      setError(err.fields?.phone === 'Already registered.' ? 'This number is already used by another account. Use a different number or log in to that account.' : err.message);
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-primary-light to-white px-4 py-10">
      <Logo className="h-10" />
      <form onSubmit={submit} noValidate className="card animate-fadeUp mt-8 w-full max-w-md p-6 sm:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-light text-primary">
          <Phone className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight">Add your mobile number</h1>
        <p className="mt-1.5 text-sm text-muted">
          Hi {account?.name?.split(' ')[0] || 'there'}, one last step. Owners, agents and buyers will use this number to reach you about
          properties.
        </p>

        {error && !phoneProblem(phone) && <div className="mt-4"><Alert>{error}</Alert></div>}

        <div className="mt-5">
          <Field label="Mobile number" id="phone" error={error && phoneProblem(phone) ? error : undefined}>
            <div className="flex">
              <span className="inline-flex items-center rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-muted">+91</span>
              <TextInput
                id="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                autoFocus
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="98765 43210"
                className="rounded-l-none"
                maxLength={16}
              />
            </div>
          </Field>
        </div>

        <div className="mt-4"><WhatsAppConsent checked={updates} onChange={setUpdates} /></div>

        <button type="submit" className="btn-primary mt-5 w-full" disabled={busy || !phone.trim()}>
          {busy && <Spinner />} Save and continue
        </button>

        <p className="mt-4 flex items-start gap-2 text-xs text-muted">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          Your number is never shown on the website. It is shared only with people you contact or who enquire on your listings.
        </p>
      </form>
      <button type="button" onClick={logout} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-heading">
        <LogOut className="h-4 w-4" /> Log out
      </button>
    </div>
  );
}
