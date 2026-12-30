// Small UI pieces for the listing form. Kept inside this folder (no imports
// from the app) so the same form runs in the dashboard and the admin panel.
// Both apps' Tailwind configs define: primary (DEFAULT/hover/light/deep),
// heading, body, muted, danger, success, warning.

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, Info, Loader2 } from 'lucide-react';

export const cls = {
  input:
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-[15px] text-heading placeholder:text-slate-400 transition focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 disabled:bg-slate-50',
  inputError: '!border-danger focus:border-danger focus:ring-danger/10',
  btn: 'inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60',
  primary: 'bg-primary text-white shadow-md shadow-primary/20 hover:bg-primary-hover',
  outline: 'border border-slate-200 bg-white text-heading hover:border-primary/40 hover:bg-primary-light/40',
  danger: 'border border-danger/30 bg-white text-danger hover:bg-danger/5',
  ghost: 'px-3 py-2 text-primary hover:bg-primary-light',
  card: 'rounded-2xl border border-slate-200/70 bg-white shadow-sm',
};

export const Button = ({ variant = 'outline', className = '', ...props }) => (
  <button type="button" className={`${cls.btn} ${cls[variant]} ${className}`} {...props} />
);

export function Spinner({ className = 'h-4 w-4' }) {
  return <Loader2 className={`${className} animate-spin`} aria-hidden="true" />;
}

export function Alert({ tone = 'error', children }) {
  if (!children) return null;
  const [style, Icon] = {
    error: ['border-danger/20 bg-danger/5 text-danger', AlertCircle],
    success: ['border-success/20 bg-success/5 text-success', CheckCircle2],
    info: ['border-primary/20 bg-primary-light text-primary-deep', Info],
    warning: ['border-warning/30 bg-warning/10 text-[#8A5A12]', AlertCircle],
  }[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex gap-2.5 rounded-xl border px-4 py-3 text-sm ${style}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function Field({ label, error, hint, id, children }) {
  return (
    <div>
      {label && <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-heading">{label}</label>}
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
      className={`${cls.input} ${error ? cls.inputError : ''} ${className}`}
      {...props}
    />
  );
}

export function TextArea({ id, error, className = '', ...props }) {
  return <textarea id={id} className={`${cls.input} min-h-[96px] ${error ? cls.inputError : ''} ${className}`} {...props} />;
}

export function Select({ id, value, onChange, options, error, className = '', ...props }) {
  return (
    <select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={`${cls.input} ${error ? cls.inputError : ''} ${className}`} {...props}>
      {options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o)).map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

export function Checkbox({ id, checked, onChange, children }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-2.5 text-sm text-body">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-primary" />
      <span>{children}</span>
    </label>
  );
}

// A closed section for things most people skip. It opens by itself on an error.
// <details> also works inside a disabled fieldset (read-only listings).
export function More({ title, Icon, note, optional = false, startOpen = false, hasError = false, children }) {
  const ref = useRef(null);
  useEffect(() => { if (startOpen && ref.current) ref.current.open = true; }, [startOpen]);
  useEffect(() => { if (hasError && ref.current) ref.current.open = true; }, [hasError]);
  return (
    <details ref={ref} className="group rounded-2xl border border-slate-200">
      <summary className="flex cursor-pointer list-none items-center gap-2.5 rounded-2xl px-4 py-3.5 text-sm font-semibold text-heading focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 [&::-webkit-details-marker]:hidden">
        {Icon && <Icon className="h-5 w-5 shrink-0 text-primary" />}
        <span className="min-w-0 flex-1">{title}{optional && <span className="ml-1.5 font-normal text-muted">(optional)</span>}</span>
        {note && <span className="shrink-0 text-xs font-medium text-success">{note}</span>}
        <ChevronDown className="h-4 w-4 shrink-0 text-muted transition group-open:rotate-180" />
      </summary>
      <div className="space-y-4 border-t border-slate-100 p-4">{children}</div>
    </details>
  );
}

const TONES = {
  gray: 'bg-slate-100 text-slate-700',
  purple: 'bg-primary-light text-primary-deep',
  green: 'bg-success/10 text-success',
  amber: 'bg-warning/15 text-[#8A5A12]',
  red: 'bg-danger/10 text-danger',
  blue: 'bg-sky-100 text-sky-800',
};
export function Badge({ tone = 'gray', children }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]}`}>{children}</span>;
}

export function Loading() {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted">
      <Spinner className="h-5 w-5 text-primary" /> Loading…
    </div>
  );
}

// Runs an async action and keeps its busy flag, message and per-field errors.
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});
  const run = useCallback(async (fn) => {
    setBusy(true);
    setError('');
    setFields({});
    try {
      return await fn();
    } catch (e) {
      setError(e.message);
      setFields(e.fields || e.payload?.fields || {});
      return undefined;
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, error, fields, run, setError };
}

// Single-choice or multi-choice pill buttons.
export function Chips({ options, value, onChange, labels = {}, multiple = false }) {
  const on = (o) => (multiple ? (value || []).includes(o) : value === o);
  const toggle = (o) => {
    if (!multiple) return onChange(o);
    onChange(on(o) ? value.filter((x) => x !== o) : [...(value || []), o]);
  };
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          type="button"
          key={o}
          onClick={() => toggle(o)}
          aria-pressed={on(o)}
          className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${on(o) ? 'bg-primary text-white shadow-md shadow-primary/20' : 'bg-white text-body ring-1 ring-slate-200 hover:ring-primary/40'}`}
        >
          {labels[o] || o}
        </button>
      ))}
    </div>
  );
}
