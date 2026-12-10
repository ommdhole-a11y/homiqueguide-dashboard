import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import { api } from '../lib/api';
import { Alert, Field, PasswordInput, PasswordStrength, Spinner } from '../components/ui';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const [pw, setPw] = useState({ password: '', confirmPassword: '' });
  const [error, setError] = useState(token ? '' : 'This reset link is incomplete. Request a new one.');
  const [fields, setFields] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setFields({});
    if (pw.password !== pw.confirmPassword) return setFields({ confirmPassword: 'Passwords do not match.' });
    setBusy(true);
    try {
      const r = await api.reset({ token, ...pw });
      navigate('/login', { replace: true, state: { message: r.message } });
    } catch (err) {
      setError(err.message);
      setFields(err.fields || {});
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Choose a new password" subtitle="After this, you will be signed out on all your devices.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Alert>{error}</Alert>
        <Field label="New password" id="password" error={fields.password}>
          <PasswordInput id="password" autoComplete="new-password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} error={fields.password} />
          <PasswordStrength value={pw.password} />
        </Field>
        <Field label="Confirm new password" id="confirmPassword" error={fields.confirmPassword}>
          <PasswordInput id="confirmPassword" autoComplete="new-password" value={pw.confirmPassword} onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })} error={fields.confirmPassword} />
        </Field>
        <button type="submit" className="btn-primary w-full" disabled={busy || !token || !pw.password}>
          {busy && <Spinner />} Save new password
        </button>
        <p className="text-center text-sm text-muted">
          Link expired? <Link to="/forgot-password" className="font-semibold text-primary hover:underline">Request a new one</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
