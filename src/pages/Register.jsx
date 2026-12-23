import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, PartyPopper } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { api, googleStartUrl, SITE_URL } from '../lib/api';
import { ACCOUNT_TYPES, roleLabel } from '../lib/roles';
import { safeNext } from './Login';
import {
  Alert,
  Checkbox,
  DevNotice,
  Divider,
  Field,
  GoogleIcon,
  OtpInput,
  PasswordInput,
  PasswordStrength,
  Spinner,
  TextInput,
  WhatsAppConsent,
  passwordScore,
  useCountdown,
} from '../components/ui';

const EMPTY = {
  name: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  acceptTerms: false,
  whatsappUpdates: false,
  company: { name: '', reraNumber: '', gstNumber: '', website: '', city: '' },
};

// Mirrors the API checks so most mistakes show before submitting.
function validate(form, isCompany) {
  const e = {};
  if (form.name.trim().length < 2) e.name = 'Enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) e.email = 'Enter a valid email address.';
  const digits = form.phone.replace(/\D/g, '');
  if (!(form.phone.trim().startsWith('+') ? digits.length >= 8 : /^(?:0|91)?[6-9]\d{9}$/.test(digits))) {
    e.phone = 'Enter a valid 10-digit mobile number.';
  }
  if (form.password.length < 8 || passwordScore(form.password) < 2) e.password = 'At least 8 characters with a letter and a number.';
  if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match.';
  if (!form.acceptTerms) e.acceptTerms = 'Please accept the Terms and Privacy Policy.';
  if (isCompany && form.company.name.trim().length < 2) e.companyName = 'Enter the company name.';
  if (isCompany && form.company.website && !/^https?:\/\/\S+\.\S+$/i.test(form.company.website)) {
    e.companyWebsite = 'Start with http:// or https://';
  }
  return e;
}

export default function Register() {
  const { config, setAccount } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // From "Post property": ?type=owner picks the account type (still changeable)
  // and ?next=/properties/new opens the listing form once the account exists.
  const next = safeNext(params.get('next'));
  const [step, setStep] = useState('type');
  const [type, setType] = useState(() => (ACCOUNT_TYPES.some((t) => t.key === params.get('type')) ? params.get('type') : ''));
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);
  const [otp, setOtp] = useState({ channel: '', code: '', sentMsg: '', devCode: '', error: '' });
  const [tickets, setTickets] = useState({});
  const [left, startCountdown] = useCountdown(30);

  const typeInfo = ACCOUNT_TYPES.find((t) => t.key === type);
  const isCompany = Boolean(typeInfo?.company);
  // What must be confirmed with a code before the account is created, in order.
  // Email is not confirmed with a code at signup; only the mobile, once SMS is live.
  const checks = [config?.smsOtp && 'phone'].filter(Boolean);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const setCompany = (key) => (e) => setForm((f) => ({ ...f, company: { ...f.company, [key]: e.target.value } }));

  const create = async ({ phoneTicket, emailTicket } = {}) => {
    const account = await api.register({
      ...form,
      accountType: type,
      phoneTicket,
      emailTicket,
      remember: true,
      company: isCompany ? form.company : undefined,
    });
    // Shown on the success screen first; the dashboard opens from its button.
    setCreated(account);
    setStep('done');
  };

  const handleApiError = (err) => {
    setError(err.message);
    if (err.fields && Object.keys(err.fields).length) {
      setErrors(err.fields);
      setStep('details');
    }
  };

  const sendOtp = async (channel) => {
    const r = channel === 'email' ? await api.sendEmailOtp(form.email, 'signup') : await api.sendOtp(form.phone, 'signup');
    setOtp({ channel, code: '', sentMsg: r.message, devCode: r.devCode || '', error: '' });
    startCountdown();
  };

  const submitDetails = async (e) => {
    e.preventDefault();
    setError('');
    const v = validate(form, isCompany);
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    try {
      if (checks.length) {
        setTickets({});
        await sendOtp(checks[0]);
        setStep('verify');
      } else {
        await create();
      }
    } catch (err) {
      handleApiError(err);
      if (err.status === 409) {
        setErrors((x) => ({
          ...x,
          phone: err.message.includes('mobile') ? 'Already registered.' : x.phone,
          email: err.message.includes('email') ? 'Already registered.' : x.email,
        }));
      }
    } finally {
      setBusy(false);
    }
  };

  const submitOtp = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const got =
        otp.channel === 'email'
          ? { emailTicket: (await api.verifySignupEmailOtp(form.email, otp.code)).emailTicket }
          : { phoneTicket: (await api.verifySignupOtp(form.phone, otp.code)).phoneTicket };
      const all = { ...tickets, ...got };
      setTickets(all);
      const next = checks[checks.indexOf(otp.channel) + 1];
      if (next) await sendOtp(next);
      else await create(all);
    } catch (err) {
      if (err.fields && Object.keys(err.fields).length) handleApiError(err);
      else setOtp((o) => ({ ...o, error: err.message }));
    } finally {
      setBusy(false);
    }
  };

  // ---------------------------------------------------------------- success
  if (step === 'done' && created) {
    return (
      <AuthLayout>
        <div className="text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-brand-purple to-brand-indigo text-white shadow-lift">
            <PartyPopper className="h-9 w-9" />
          </div>
          <h1 className="mt-6 text-[28px] font-extrabold tracking-tight">Welcome, {created.name.split(' ')[0]}!</h1>
          <p className="mt-2 text-muted">
            Your {roleLabel(created.primaryRole)} account is ready.
            {!created.phoneVerified && ' We will ask you to verify your mobile number once SMS verification is live.'}
          </p>
          <button className="btn-primary mt-8 w-full" onClick={() => {
              setAccount(created);
              navigate(next || '/', { replace: true });
            }}>
            {next === '/properties/new' ? 'Post your property' : 'Go to my dashboard'} <ArrowRight className="h-4 w-4" />
          </button>
          <a href={SITE_URL} className="btn-ghost mt-3 w-full">Browse properties</a>
        </div>
      </AuthLayout>
    );
  }

  // ---------------------------------------------------------------- account type
  if (step === 'type') {
    return (
      <AuthLayout wide title="Create your account" subtitle="First, tell us how you will use HomiqueGuide. You can do more with the same account later.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="radiogroup" aria-label="Account type">
          {ACCOUNT_TYPES.map(({ key, label, text, Icon }, i) => {
            const active = type === key;
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setType(key)}
                style={{ animationDelay: `${i * 40}ms` }}
                className={`group relative flex animate-fadeUp flex-col items-start rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lift ${
                  active ? 'border-primary bg-primary-light/60 ring-2 ring-primary/30' : 'border-slate-200 bg-white hover:border-primary/40'
                }`}
              >
                {active && (
                  <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white">
                    <Check className="h-3 w-3" />
                  </span>
                )}
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${active ? 'bg-primary text-white' : 'bg-primary-light text-primary group-hover:bg-primary group-hover:text-white'}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="mt-3 text-sm font-bold text-heading">{label}</span>
                <span className="mt-0.5 text-xs leading-snug text-muted">{text}</span>
              </button>
            );
          })}
        </div>
        <button className="btn-primary mt-6 w-full" disabled={!type} onClick={() => setStep('details')}>
          Continue {type && `as ${typeInfo.label}`} <ArrowRight className="h-4 w-4" />
        </button>
        {config?.google && type && !isCompany && (
          <>
            <Divider>or</Divider>
            <a href={googleStartUrl(type, true)} className="btn-outline w-full">
              <GoogleIcon /> Sign up with Google
            </a>
            <p className="mt-2 text-center text-xs text-muted">
              By continuing with Google you agree to our{' '}
              <a className="underline" href={`${SITE_URL}/terms-of-service`}>Terms</a> and{' '}
              <a className="underline" href={`${SITE_URL}/privacy-policy`}>Privacy Policy</a>.
            </p>
          </>
        )}
        <p className="mt-8 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link to={next ? `/login?next=${encodeURIComponent(next)}` : '/login'} className="font-semibold text-primary hover:underline">Log in</Link>
        </p>
      </AuthLayout>
    );
  }

  // ---------------------------------------------------------------- verify phone
  if (step === 'verify') {
    return (
      <AuthLayout title={otp.channel === 'email' ? 'Confirm your email' : 'Verify your mobile'} subtitle={otp.sentMsg}>
        <form onSubmit={submitOtp} className="space-y-4" noValidate>
          <Alert>{error}</Alert>
          <OtpInput value={otp.code} onChange={(code) => setOtp((o) => ({ ...o, code, error: '' }))} error={otp.error} />
          {otp.error && <p className="text-[13px] text-danger">{otp.error}</p>}
          <DevNotice show={otp.devCode && (otp.channel === 'email' ? config?.emailDevMode : config?.smsDevMode)}>
            your code is {otp.devCode} ({otp.channel === 'email' ? 'email' : 'SMS'} is not sent in development).
          </DevNotice>
          {otp.channel === 'email' && <p className="text-xs text-muted">Can&apos;t find it? Check your spam folder.</p>}
          <button type="submit" className="btn-primary w-full" disabled={busy || otp.code.length !== 6}>
            {busy && <Spinner />} {checks[checks.indexOf(otp.channel) + 1] ? 'Verify and continue' : 'Verify and create account'}
          </button>
          <div className="flex items-center justify-between text-sm">
            <button type="button" className="inline-flex items-center gap-1 font-medium text-muted hover:text-primary" onClick={() => setStep('details')}>
              <ArrowLeft className="h-4 w-4" /> Edit details
            </button>
            {left > 0 ? (
              <span className="text-muted">Resend in {left}s</span>
            ) : (
              <button
                type="button"
                className="font-semibold text-primary hover:underline"
                onClick={() => sendOtp(otp.channel).catch((err) => setOtp((o) => ({ ...o, error: err.message })))}
              >
                Resend code
              </button>
            )}
          </div>
        </form>
      </AuthLayout>
    );
  }

  // ---------------------------------------------------------------- details
  return (
    <AuthLayout
      wide
      title={`Your ${typeInfo.label} account`}
      subtitle={isCompany ? 'Your details first, then your company.' : 'Just a few details and you are in.'}
    >
      <button type="button" onClick={() => setStep('type')} className="mb-5 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-primary">
        <ArrowLeft className="h-4 w-4" /> Change account type
      </button>
      <form onSubmit={submitDetails} className="space-y-4" noValidate>
        <Alert>{error}</Alert>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" id="name" error={errors.name}>
            <TextInput id="name" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} placeholder="As on your ID" />
          </Field>
          <Field label="Mobile number" id="phone" error={errors.phone} hint={config?.smsOtp ? 'We will verify it with an OTP.' : undefined}>
            <TextInput id="phone" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} error={errors.phone} placeholder="98765 43210" />
          </Field>
        </div>
        <Field label="Email address" id="email" error={errors.email} hint={config?.emailOtp ? 'We will send a 6-digit code to confirm it.' : undefined}>
          <TextInput id="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} placeholder="you@example.com" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" id="password" error={errors.password}>
            <PasswordInput id="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} />
            <PasswordStrength value={form.password} />
          </Field>
          <Field label="Confirm password" id="confirmPassword" error={errors.confirmPassword}>
            <PasswordInput id="confirmPassword" autoComplete="new-password" value={form.confirmPassword} onChange={set('confirmPassword')} error={errors.confirmPassword} />
          </Field>
        </div>

        {isCompany && (
          <fieldset className="rounded-2xl border border-slate-200 bg-canvas p-4 sm:p-5">
            <legend className="px-1 text-sm font-bold text-heading">Company details</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Company name" id="companyName" error={errors.companyName}>
                <TextInput id="companyName" autoComplete="organization" value={form.company.name} onChange={setCompany('name')} error={errors.companyName} />
              </Field>
              <Field label="City" id="companyCity">
                <TextInput id="companyCity" value={form.company.city} onChange={setCompany('city')} placeholder="e.g. Pune" />
              </Field>
              <Field label="RERA number" id="rera" hint="Optional now, needed for verification.">
                <TextInput id="rera" value={form.company.reraNumber} onChange={setCompany('reraNumber')} />
              </Field>
              <Field label="GST number" id="gst" hint="Optional">
                <TextInput id="gst" value={form.company.gstNumber} onChange={setCompany('gstNumber')} className="uppercase" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Website" id="companyWebsite" error={errors.companyWebsite} hint="Optional">
                  <TextInput id="companyWebsite" type="url" value={form.company.website} onChange={setCompany('website')} error={errors.companyWebsite} placeholder="https://" />
                </Field>
              </div>
            </div>
          </fieldset>
        )}

        <div>
          <Checkbox id="terms" checked={form.acceptTerms} onChange={(v) => setForm((f) => ({ ...f, acceptTerms: v }))} error={errors.acceptTerms}>
            I agree to the{' '}
            <a href={`${SITE_URL}/terms-of-service`} target="_blank" rel="noreferrer" className="font-semibold text-primary hover:underline">Terms of Service</a> and{' '}
            <a href={`${SITE_URL}/privacy-policy`} target="_blank" rel="noreferrer" className="font-semibold text-primary hover:underline">Privacy Policy</a>, and consent to HomiqueGuide processing my details to run my account.
          </Checkbox>
          {errors.acceptTerms && <p className="mt-1.5 text-[13px] text-danger">{errors.acceptTerms}</p>}
        </div>
        <WhatsAppConsent checked={form.whatsappUpdates} onChange={(v) => setForm((f) => ({ ...f, whatsappUpdates: v }))} />

        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy && <Spinner />} {checks[0] === 'email' ? 'Continue to confirm email' : checks[0] === 'phone' ? 'Continue to verify mobile' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  );
}
