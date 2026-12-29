import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, Mail, Smartphone, ArrowRight } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { api, googleStartUrl } from '../lib/api';
import { siteReturn, rememberNext } from '../lib/returnTo';
import {
  Alert,
  Checkbox,
  DevNotice,
  Divider,
  Field,
  GoogleIcon,
  OtpInput,
  PasswordInput,
  Spinner,
  TextInput,
  useCountdown,
} from '../components/ui';

// Only same-app paths, never another site.
export const safeNext = (p) => (typeof p === 'string' && p.startsWith('/') && !p.startsWith('//') && !p.includes('\\') ? p : '');

const GOOGLE_ERRORS = {
  google_unavailable: 'Google sign-in is not available yet. Use email or mobile instead.',
  google_failed: 'Google sign-in did not complete. Please try again.',
  cancelled: 'Google sign-in was cancelled.',
  state: 'Google sign-in expired. Please try again.',
  staff_account: 'This email belongs to a staff account. Use the admin panel.',
  inactive: 'This account is not active. Contact support.',
};

export default function Login() {
  const { config, setAccount } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [tab, setTab] = useState('email');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState(GOOGLE_ERRORS[params.get('error')] || '');
  const [info, setInfo] = useState(location.state?.message || '');

  // Only sign-in methods that work right now are offered.
  const tabs = [
    ['email', 'Password', KeyRound],
    config?.emailOtp && ['emailotp', 'Email code', Mail],
    (config?.smsOtp || !config?.emailOtp) && ['otp', 'Mobile OTP', Smartphone],
  ].filter(Boolean);

  const goNext = (account) => {
    const site = siteReturn(params.get('next'));
    // Accounts without a mobile number add it first (the dashboard asks), then return.
    if (site && !account?.phone) {
      rememberNext(params.get('next'));
      setAccount(account);
      navigate('/', { replace: true });
      return;
    }
    if (site) {
      window.location.replace(site);
      return;
    }
    setAccount(account);
    navigate(location.state?.from || safeNext(params.get('next')) || '/', { replace: true });
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to manage your properties, enquiries and leads.">
      <div className={`mb-6 grid rounded-xl bg-slate-100 p-1 ${tabs.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`} role="tablist">
        {tabs.map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => {
              setTab(key);
              setError('');
            }}
            className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
              tab === key ? 'bg-white text-primary shadow-sm' : 'text-muted hover:text-heading'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        <Alert tone="success">{info}</Alert>
        <Alert>{error}</Alert>
      </div>

      {tab === 'email' ? (
        <EmailForm remember={remember} setError={setError} onDone={goNext} clearInfo={() => setInfo('')} />
      ) : tab === 'emailotp' ? (
        <OtpForm channel="email" remember={remember} setError={setError} onDone={goNext} devMode={config?.emailDevMode} />
      ) : config?.smsOtp ? (
        <OtpForm channel="phone" remember={remember} setError={setError} onDone={goNext} devMode={config?.smsDevMode} />
      ) : (
        <div className="mt-4">
          <Alert tone="info">Mobile OTP login is being set up and will be available soon. Please use email for now.</Alert>
        </div>
      )}

      <div className="mt-5 flex items-center justify-between">
        <Checkbox id="remember" checked={remember} onChange={setRemember}>
          Remember me for 30 days
        </Checkbox>
        <Link to="/forgot-password" className="text-sm font-semibold text-primary hover:underline">
          Forgot password?
        </Link>
      </div>

      {config?.google && (
        <>
          <Divider>or</Divider>
          <a href={googleStartUrl(null, remember)} onClick={() => rememberNext(params.get('next'))} className="btn-outline w-full">
            <GoogleIcon /> Continue with Google
          </a>
          <p className="mt-2 text-center text-xs text-muted">New here? Continuing with Google creates a buyer account.</p>
        </>
      )}

      <p className="mt-8 text-center text-sm text-muted">
        New to HomiqueGuide?{' '}
        <Link to={safeNext(params.get('next')) ? `/register?next=${encodeURIComponent(params.get('next'))}` : '/register'} className="font-semibold text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}

function EmailForm({ remember, setError, onDone, clearInfo }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    clearInfo();
    setBusy(true);
    try {
      onDone(await api.login(email, password, remember));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
      <Field label="Email address" id="email">
        <TextInput id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
      </Field>
      <Field label="Password" id="password">
        <PasswordInput id="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" />
      </Field>
      <button type="submit" className="btn-primary w-full" disabled={busy || !email || !password}>
        {busy ? <Spinner /> : null} Log in {busy ? null : <ArrowRight className="h-4 w-4" />}
      </button>
    </form>
  );
}

function OtpForm({ channel, remember, setError, onDone, devMode }) {
  const isEmail = channel === 'email';
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState('phone');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [sentMsg, setSentMsg] = useState('');
  const [devCode, setDevCode] = useState('');
  const [left, startCountdown] = useCountdown(30);
  const [codeError, setCodeError] = useState('');

  const send = async (e) => {
    e?.preventDefault();
    setError('');
    setBusy(true);
    try {
      const r = isEmail ? await api.sendEmailOtp(phone, 'login') : await api.sendOtp(phone, 'login');
      setSentMsg(r.message);
      setDevCode(r.devCode || '');
      setStep('code');
      setCode('');
      startCountdown();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e) => {
    e.preventDefault();
    setError('');
    setCodeError('');
    setBusy(true);
    try {
      onDone(isEmail ? await api.loginEmailOtp(phone, code, remember) : await api.loginOtp(phone, code, remember));
    } catch (err) {
      setCodeError(err.message);
      setBusy(false);
    }
  };

  if (step === 'phone' && isEmail) {
    return (
      <form onSubmit={send} className="mt-4 space-y-4" noValidate>
        <Field label="Email address" id="otp-email" hint="We will email you a 6-digit code. No password needed.">
          <TextInput id="otp-email" type="email" autoComplete="email" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="you@example.com" />
        </Field>
        <button type="submit" className="btn-primary w-full" disabled={busy || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(phone.trim())}>
          {busy && <Spinner />} Email me a code
        </button>
      </form>
    );
  }

  if (step === 'phone') {
    return (
      <form onSubmit={send} className="mt-4 space-y-4" noValidate>
        <Field label="Mobile number" id="phone" hint="We will send a 6-digit code by SMS.">
          <div className="flex">
            <span className="flex items-center rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 px-3 text-sm font-medium text-muted">+91</span>
            <TextInput id="phone" type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" className="rounded-l-none" />
          </div>
        </Field>
        <button type="submit" className="btn-primary w-full" disabled={busy || phone.replace(/\D/g, '').length < 10}>
          {busy && <Spinner />} Send OTP
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={verify} className="mt-4 space-y-4" noValidate>
      <p className="text-sm text-body">
        {sentMsg}{' '}
        <button type="button" className="font-semibold text-primary hover:underline" onClick={() => setStep('phone')}>
          {isEmail ? 'Change email' : 'Change number'}
        </button>
      </p>
      <OtpInput value={code} onChange={(v) => { setCode(v); setCodeError(''); }} error={codeError} />
      {codeError && <p className="text-[13px] text-danger">{codeError}</p>}
      <DevNotice show={devMode && devCode}>your code is {devCode} ({isEmail ? 'email' : 'SMS'} is not sent in development).</DevNotice>
      {isEmail && <p className="text-xs text-muted">Can&apos;t find it? Check your spam folder.</p>}
      <button type="submit" className="btn-primary w-full" disabled={busy || code.length !== 6}>
        {busy && <Spinner />} Verify and log in
      </button>
      <p className="text-center text-sm text-muted">
        Didn&apos;t get it?{' '}
        {left > 0 ? (
          <span>Resend in {left}s</span>
        ) : (
          <button type="button" onClick={send} className="font-semibold text-primary hover:underline" disabled={busy}>
            Resend code
          </button>
        )}
      </p>
    </form>
  );
}
