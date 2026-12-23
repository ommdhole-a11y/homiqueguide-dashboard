import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react';

export function Logo({ white = false, className = 'h-9' }) {
  return <img src={white ? '/logo-white.svg' : '/logo.svg'} alt="HomiqueGuide" className={`${className} w-auto`} />;
}

export function Spinner({ className = 'h-4 w-4' }) {
  return <Loader2 className={`${className} animate-spin`} aria-hidden="true" />;
}

export function Alert({ tone = 'error', children }) {
  if (!children) return null;
  const styles = {
    error: ['border-danger/20 bg-danger/5 text-danger', AlertCircle],
    success: ['border-success/20 bg-success/5 text-success', CheckCircle2],
    info: ['border-primary/20 bg-primary-light text-primary-deep', Info],
    warning: ['border-warning/30 bg-warning/10 text-[#8A5A12]', AlertCircle],
  }[tone];
  const Icon = styles[1];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex animate-fadeUp gap-2.5 rounded-xl border px-4 py-3 text-sm ${styles[0]}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function Field({ label, error, hint, id, children, right }) {
  return (
    <div>
      {label && (
        <div className="flex items-center justify-between">
          <label htmlFor={id} className="label">{label}</label>
          {right}
        </div>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-[13px] text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-[13px] text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextInput({ id, error, className = '', ...props }) {
  return (
    <input
      id={id}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${id}-error` : undefined}
      className={`input ${error ? 'input-error' : ''} ${className}`}
      {...props}
    />
  );
}

export function PasswordInput({ id, error, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <TextInput id={id} error={error} type={show ? 'text' : 'password'} className="pr-12" {...props} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted hover:text-primary"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
      </button>
    </div>
  );
}

// Same rules as the API: 8+ chars, a letter and a number. Extra points for length and symbols.
export function passwordScore(p = '') {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Za-z]/.test(p) && /\d/.test(p)) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (p.length >= 12 || /[^A-Za-z0-9]/.test(p)) s++;
  return s;
}

export function PasswordStrength({ value }) {
  if (!value) return null;
  const score = passwordScore(value);
  const labels = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['bg-danger', 'bg-danger', 'bg-warning', 'bg-success', 'bg-success'];
  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i < score ? colors[score] : 'bg-slate-200'}`} />
        ))}
      </div>
      <p className="mt-1 text-xs text-muted">
        Strength: <span className="font-semibold text-heading">{labels[score]}</span> · at least 8 characters with a letter and a number
      </p>
    </div>
  );
}

// Six single-digit boxes; supports paste and SMS autofill (autocomplete="one-time-code").
export function OtpInput({ value, onChange, error, autoFocus = true }) {
  const refs = useRef([]);
  const digits = value.padEnd(6, ' ').slice(0, 6).split('');
  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);

  const setAt = (i, d) => {
    const next = digits.map((c) => (c === ' ' ? '' : c));
    next[i] = d;
    onChange(next.join('').slice(0, 6));
  };

  return (
    <div className={`flex justify-between gap-2 ${error ? 'animate-shake' : ''}`} key={error || 'ok'}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={6}
          aria-label={`Digit ${i + 1}`}
          value={d.trim()}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, '');
            if (v.length > 1) {
              onChange(v.slice(0, 6));
              refs.current[Math.min(v.length, 5)]?.focus();
              return;
            }
            setAt(i, v);
            if (v && i < 5) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !digits[i].trim() && i > 0) refs.current[i - 1]?.focus();
            if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
            if (e.key === 'ArrowRight' && i < 5) refs.current[i + 1]?.focus();
          }}
          className={`h-14 w-0 min-w-0 flex-1 rounded-xl border sm:h-[60px] text-center text-xl font-bold text-heading transition focus:outline-none focus:ring-4 ${
            error ? 'border-danger focus:ring-danger/10' : 'border-slate-200 focus:border-primary focus:ring-primary/10'
          }`}
        />
      ))}
    </div>
  );
}

// Countdown for "Resend code".
export function useCountdown(seconds) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (left <= 0) return undefined;
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return [left, () => setLeft(seconds)];
}

export function Checkbox({ id, checked, onChange, children, error }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-2.5 text-sm text-body">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className={`mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-[#6633EC] ${error ? 'outline outline-1 outline-danger' : ''}`}
      />
      <span>{children}</span>
    </label>
  );
}

// Meta needs the person's own yes, with our name in it, so it is never ticked for them.
export function WhatsAppConsent({ checked, onChange }) {
  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
      <Checkbox id="wa-updates" checked={checked} onChange={onChange}>
        <strong className="text-heading">Get HomiqueGuide updates on WhatsApp.</strong> Help with your listing, homes near the ones you viewed, and 2 to 3 tips or offers a week. Reply STOP any time.
      </Checkbox>
    </div>
  );
}

export function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function Divider({ children }) {
  return (
    <div className="my-5 flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-muted">
      <span className="h-px flex-1 bg-slate-200" />
      {children}
      <span className="h-px flex-1 bg-slate-200" />
    </div>
  );
}

export function DevNotice({ show, children }) {
  if (!show) return null;
  return (
    <p className="mt-2 rounded-lg border border-dashed border-warning/50 bg-warning/10 px-3 py-2 text-xs text-[#8A5A12]">
      Development mode: {children}
    </p>
  );
}
