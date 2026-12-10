// Building blocks for dashboard pages.
import { useCallback, useEffect, useRef, useState } from 'react';
import { X, Inbox, ChevronLeft, ChevronRight } from 'lucide-react';
import { Spinner, Alert } from './ui';

export function PageHeader({ title, subtitle, actions, back }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back}
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, subtitle, actions, children, className = '', padded = true }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            {title && <h2 className="font-bold text-heading">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className={padded ? 'p-5' : ''}>{children}</div>
    </section>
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
export function Badge({ tone = 'gray', children, className = '' }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]} ${className}`}>{children}</span>;
}

export function Stat({ label, value, hint, Icon, tone = 'purple' }) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-medium text-muted">{label}</p>
        {Icon && (
          <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${TONES[tone]}`}>
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className="mt-2 text-2xl font-extrabold text-heading">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Empty({ Icon = Inbox, title, children, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-light text-primary">
        <Icon className="h-6 w-6" />
      </span>
      <p className="mt-3 font-semibold text-heading">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted">
      <Spinner className="h-5 w-5 text-primary" /> {label}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    ref.current?.querySelector('input,select,textarea,button')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <button className="absolute inset-0 bg-brand-deep/40 backdrop-blur-sm" aria-label="Close" onClick={onClose} />
      <div ref={ref} className={`relative max-h-[92vh] w-full animate-fadeUp overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
          <h2 className="font-bold text-heading">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-slate-100" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
        {footer && <div className="sticky bottom-0 flex justify-end gap-2 border-t border-slate-100 bg-white px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function Select({ id, value, onChange, options, error, className = '', ...props }) {
  return (
    <select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={`input ${error ? 'input-error' : ''} ${className}`} {...props}>
      {options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o)).map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

export function TextArea({ id, error, className = '', ...props }) {
  return <textarea id={id} className={`input min-h-[96px] ${error ? 'input-error' : ''} ${className}`} {...props} />;
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="-mx-1 mb-4 flex gap-1 overflow-x-auto px-1 pb-1" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
            value === t.value ? 'bg-primary text-white' : 'bg-white text-body ring-1 ring-slate-200 hover:text-primary'
          }`}
        >
          {t.label}
          {t.count !== undefined && <span className={`ml-1.5 ${value === t.value ? 'text-white/80' : 'text-muted'}`}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Pager({ page, total, limit, onChange }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between px-5 py-3 text-sm text-muted">
      <span>Page {page} of {pages} · {total} total</span>
      <div className="flex gap-1">
        <button className="btn-outline px-2.5 py-1.5" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
        <button className="btn-outline px-2.5 py-1.5" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

// Loads data with fn(); re-runs when deps change. Returns { data, error, loading, reload, setData }.
export function useLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  const run = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const data = await fn();
      setState({ data, error: '', loading: false });
    } catch (e) {
      setState({ data: null, error: e.message, loading: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => {
    run();
  }, [run]);
  return { ...state, reload: run, setData: (data) => setState((s) => ({ ...s, data })) };
}

// Runs an async action with busy and error state.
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
      setFields(e.fields || {});
      return undefined;
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, error, fields, run, setError };
}

export function ErrorBox({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="space-y-3">
      <Alert>{error}</Alert>
      {onRetry && <button className="btn-outline" onClick={onRetry}>Try again</button>}
    </div>
  );
}

// Simple dependency-free charts.
export function BarChart({ data, valueKey, labelKey, height = 140, color = '#6633EC' }) {
  const max = Math.max(1, ...data.map((d) => d[valueKey]));
  return (
    <div className="flex items-end gap-[3px]" style={{ height }} role="img" aria-label={`Chart of ${valueKey}`}>
      {data.map((d) => (
        <div key={d[labelKey]} className="group relative flex-1" style={{ height: '100%' }}>
          <div className="absolute bottom-0 w-full rounded-t" style={{ height: `${(d[valueKey] / max) * 100}%`, minHeight: d[valueKey] ? 3 : 1, background: d[valueKey] ? color : '#E8E6F2' }} />
          <span className="pointer-events-none absolute -top-7 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded bg-heading px-1.5 py-0.5 text-[11px] text-white group-hover:block">
            {d[labelKey]}: {d[valueKey]}
          </span>
        </div>
      ))}
    </div>
  );
}

export function HBars({ rows, labelKey = 'label', valueKey = 'n' }) {
  const max = Math.max(1, ...rows.map((r) => r[valueKey]));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r[labelKey]}>
          <div className="mb-1 flex justify-between text-[13px]">
            <span className="text-body">{r[labelKey]}</span>
            <span className="font-semibold text-heading">{r[valueKey]}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100">
            <div className="h-2 rounded-full bg-gradient-to-r from-brand-purple to-brand-indigo" style={{ width: `${(r[valueKey] / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
