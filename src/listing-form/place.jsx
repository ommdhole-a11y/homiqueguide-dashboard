// Type-ahead for city and area, and the help buttons above the form.
import { useEffect, useRef, useState } from 'react';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { TextInput } from './ui';

// load(text) -> [{ key, title, note, ... }]. Free text is always allowed.
export function Suggest({ id, value, onChange, onPick, load, error, placeholder }) {
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  const box = useRef(null);
  const typed = useRef(false);
  useEffect(() => {
    if (!typed.current || !load) return undefined;
    let alive = true;
    const t = setTimeout(() => load(value).then((r) => { if (alive) { setList(r); setAt(-1); setOpen(r.length > 0); } }).catch(() => {}), 180);
    return () => { alive = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  useEffect(() => {
    const h = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const pick = (o) => { typed.current = false; onPick(o); setOpen(false); };
  const onKey = (e) => {
    if (!open || !list.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setAt((n) => (n + 1) % list.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setAt((n) => (n - 1 + list.length) % list.length); }
    if (e.key === 'Enter' && at >= 0) { e.preventDefault(); pick(list[at]); }
    if (e.key === 'Escape') setOpen(false);
  };
  return (
    <div className="relative" ref={box}>
      <TextInput id={id} value={value} error={error} placeholder={placeholder} autoComplete="off" role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list" onKeyDown={onKey}
        onFocus={() => { if (!value && load) { typed.current = true; load('').then((r) => { setList(r); setOpen(r.length > 0); }).catch(() => {}); } }}
        onChange={(e) => { typed.current = true; onChange(e.target.value); }} />
      {open && (
        <ul id={`${id}-list`} role="listbox" className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
          {list.map((o, i) => (
            <li key={o.key} role="option" aria-selected={i === at}>
              <button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(o)} className={`flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm ${i === at ? 'bg-primary-light text-primary' : 'text-heading hover:bg-slate-50'}`}>
                <MapPin className="h-4 w-4 shrink-0 text-primary" /> <span className="min-w-0 flex-1 truncate font-semibold">{o.title}</span> <span className="shrink-0 text-xs text-muted">{o.note}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Help is two taps away without taking space from the form.
const PHONE = '+918878025649';
export function HelpLinks() {
  const c = 'inline-flex h-10 w-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold sm:w-auto sm:px-3';
  return (
    <div className="flex shrink-0 gap-2">
      <a href={`tel:${PHONE}`} aria-label="Call us for help" className={`${c} text-primary hover:border-primary/40`}><Phone className="h-4 w-4" /> <span className="hidden sm:inline">Call</span></a>
      <a href={`https://wa.me/${PHONE.slice(1)}`} target="_blank" rel="noreferrer" aria-label="WhatsApp us for help" className={`${c} text-success hover:border-success/40`}><MessageCircle className="h-4 w-4" /> <span className="hidden sm:inline">WhatsApp</span></a>
    </div>
  );
}
