// Type-ahead for city and area, and the "Quick tips" panel beside the form.
import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Headset, Lightbulb, MapPin, MessageCircle, Phone } from 'lucide-react';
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

const TIPS = [
  'Pick the city and area from the list, so your property shows on the map.',
  'Add 5 or more bright photos: hall, kitchen, bedroom, bathroom and the building.',
  'Write the real price. Listings with a clear price get more calls.',
  'Select the approvals you have papers for, like NMRDA or RERA.',
  'Keep your phone on. Buyers call soon after a listing goes live.',
];
const PHONE = '+918878025649';
export function HelpPanel({ step }) {
  return (
    <aside className="space-y-4 lg:sticky lg:top-24">
      <div className="rounded-2xl border border-primary/15 bg-gradient-to-br from-primary-light to-white p-5">
        <p className="flex items-center gap-2 font-bold text-heading"><Lightbulb className="h-5 w-5 text-primary" /> Quick tips</p>
        <ul className="mt-3 space-y-2.5">
          {TIPS.map((t, i) => <li key={t} className={`flex gap-2 text-[13px] leading-5 ${i === step ? 'font-semibold text-heading' : 'text-body'}`}><CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${i === step ? 'text-primary' : 'text-success'}`} /> {t}</li>)}
        </ul>
      </div>
      <div className="rounded-2xl bg-gradient-to-br from-[#372BD8] to-[#6633EC] p-5 text-white">
        <p className="flex items-center gap-2 font-bold"><Headset className="h-5 w-5" /> Need help?</p>
        <p className="mt-1 text-[13px] text-white/85">Talk to our team. We can help you fill this form.</p>
        <div className="mt-4 grid gap-2">
          <a href={`tel:${PHONE}`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#372BD8] hover:bg-white/90"><Phone className="h-4 w-4" /> +91 8878025649</a>
          <a href={`https://wa.me/${PHONE.slice(1)}`} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-bold ring-1 ring-white/30 hover:bg-white/25"><MessageCircle className="h-4 w-4" /> WhatsApp</a>
        </div>
      </div>
    </aside>
  );
}
