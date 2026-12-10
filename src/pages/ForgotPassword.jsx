import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, MailCheck } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { Alert, DevNotice, Field, OtpInput, PasswordInput, PasswordStrength, Spinner, TextInput, useCountdown } from '../components/ui';

const isEmail = (v) => v.includes('@');

export default function ForgotPassword() {
  const { config } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [step, setStep] = useState('ask');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [devCode, setDevCode] = useState('');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState({ password: '', confirmPassword: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [left, startCountdown] = useCountdown(30);

  const ask = async (e) => {
    e?.preventDefault();
    setError('');
    setBusy(true);
    try {
      const r = await api.forgot(identifier.trim());
      setMessage(r.message);
      setDevCode(r.devCode || '');
      setStep(r.channel === 'sms' ? 'code' : 'sent');
      startCountdown();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const reset = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    if (pw.password !== pw.confirmPassword) {
      setFieldErrors({ confirmPassword: 'Passwords do not match.' });
      return;
    }
    setBusy(true);
    try {
      const r = await api.reset({ phone: identifier.trim(), code, ...pw });
      navigate('/login', { replace: true, state: { message: r.message } });
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fields || {});
      setBusy(false);
    }
  };

  const unavailable =
    identifier && (isEmail(identifier) ? config && !config.emailReset : config && !config.smsOtp);

  if (step === 'sent') {
    return (
      <AuthLayout>
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-light text-primary">
            <MailCheck className="h-8 w-8" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold">Check your email</h1>
          <p className="mt-2 text-muted">{message}</p>
          <p className="mt-4 text-sm text-muted">The link works once and expires in 30 minutes. Check spam if you do not see it.</p>
          <DevNotice show={config?.emailDevMode}>the email is written to the API server log instead of being sent.</DevNotice>
          <Link to="/login" className="btn-primary mt-8 w-full">Back to log in</Link>
          <p className="mt-4 text-sm text-muted">
            {left > 0 ? `You can resend in ${left}s` : <button className="font-semibold text-primary hover:underline" onClick={ask}>Resend email</button>}
          </p>
        </div>
      </AuthLayout>
    );
  }

  if (step === 'code') {
    return (
      <AuthLayout title="Set a new password" subtitle={message}>
        <form onSubmit={reset} className="space-y-4" noValidate>
          <Alert>{error}</Alert>
          <Field label="6-digit code" id="code">
            <OtpInput value={code} onChange={setCode} />
          </Field>
          <DevNotice show={config?.smsDevMode && devCode}>your code is {devCode}.</DevNotice>
          <Field label="New password" id="password" error={fieldErrors.password}>
            <PasswordInput id="password" autoComplete="new-password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} error={fieldErrors.password} />
            <PasswordStrength value={pw.password} />
          </Field>
          <Field label="Confirm new password" id="confirmPassword" error={fieldErrors.confirmPassword}>
            <PasswordInput id="confirmPassword" autoComplete="new-password" value={pw.confirmPassword} onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })} error={fieldErrors.confirmPassword} />
          </Field>
          <button type="submit" className="btn-primary w-full" disabled={busy || code.length !== 6 || !pw.password}>
            {busy && <Spinner />} Change password
          </button>
          <p className="text-center text-sm text-muted">
            {left > 0 ? `Resend code in ${left}s` : <button type="button" className="font-semibold text-primary hover:underline" onClick={ask}>Resend code</button>}
          </p>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Forgot your password?" subtitle="Enter the email or mobile number on your account. We will send you a way to reset it.">
      <form onSubmit={ask} className="space-y-4" noValidate>
        <Alert>{error}</Alert>
        <Field label="Email or mobile number" id="identifier">
          <TextInput id="identifier" autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="you@example.com or 98765 43210" />
        </Field>
        {unavailable && (
          <Alert tone="info">
            Reset by {isEmail(identifier) ? 'email' : 'SMS'} is being set up. {isEmail(identifier) ? 'Try your mobile number' : 'Try your email'} or contact support.
          </Alert>
        )}
        <button type="submit" className="btn-primary w-full" disabled={busy || !identifier.trim() || unavailable}>
          {busy && <Spinner />} Send reset instructions
        </button>
      </form>
      <Link to="/login" className="mt-8 flex items-center justify-center gap-1 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to log in
      </Link>
    </AuthLayout>
  );
}
