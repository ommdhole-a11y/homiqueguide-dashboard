import { useRef, useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { fileUrl, uploadFile } from '../lib/api';
import { Spinner } from './ui';

export const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');

// Round photo, or the initials when there is none. square: company logos.
export function Avatar({ name, url, size = 'h-9 w-9 text-sm', square = false }) {
  const shape = square ? 'rounded-2xl' : 'rounded-full';
  if (url) return <img src={fileUrl(url.replace(/\.webp$/, '-640.webp'))} alt="" onError={(e) => { if (!e.currentTarget.dataset.full) { e.currentTarget.dataset.full = '1'; e.currentTarget.src = fileUrl(url); } }} className={`${size} ${shape} shrink-0 bg-white object-cover ring-1 ring-slate-200`} />;
  return <span className={`${size} ${shape} flex shrink-0 items-center justify-center bg-gradient-to-br from-brand-purple to-brand-indigo font-bold text-white`}>{initials(name)}</span>;
}

// Photo with a camera button. onSave(url) stores it ('' removes it).
export function PhotoPicker({ name, url, square, label, hint, onSave }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (fn) => {
    setBusy(true);
    setError('');
    try { await fn(); } catch (e) { setError(e.message); } finally { setBusy(false); if (input.current) input.current.value = ''; }
  };
  const pick = (file) => file && run(async () => {
    if (!file.type.startsWith('image/')) throw new Error('Choose a photo (JPG, PNG or WebP).');
    const saved = await uploadFile(file);
    if (saved.kind !== 'image') throw new Error('Choose a photo (JPG, PNG or WebP).');
    await onSave(saved.url);
  });
  return (
    <div className="flex items-center gap-4">
      <div className="relative shrink-0">
        <Avatar name={name} url={url} square={square} size="h-20 w-20 text-2xl sm:h-24 sm:w-24" />
        <button type="button" onClick={() => input.current?.click()} disabled={busy} aria-label={`Change ${label.toLowerCase()}`} className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white shadow-md ring-4 ring-white transition hover:bg-primary-hover">
          {busy ? <Spinner /> : <Camera className="h-4 w-4" />}
        </button>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => pick(e.target.files[0])} />
      </div>
      <div className="min-w-0">
        <p className="font-bold text-heading">{label}</p>
        <p className="mt-0.5 text-[13px] text-muted">{hint}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className="btn-outline px-3 py-1.5 text-xs" disabled={busy} onClick={() => input.current?.click()}>{url ? 'Change' : 'Upload'}</button>
          {url && <button type="button" className="btn-ghost px-3 py-1.5 text-xs text-danger" disabled={busy} onClick={() => run(() => onSave(''))}><Trash2 className="h-3.5 w-3.5" /> Remove</button>}
        </div>
        {error && <p className="mt-2 text-[13px] text-danger" role="alert">{error}</p>}
      </div>
    </div>
  );
}
