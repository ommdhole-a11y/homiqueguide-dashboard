// Display helpers. Server times are ISO strings or SQLite "YYYY-MM-DD HH:MM:SS" (UTC).
export const toDate = (s) => {
  if (!s) return null;
  const d = new Date(/^\d{4}-\d{2}-\d{2} \d/.test(s) ? s.replace(' ', 'T') + 'Z' : s);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const fmtDate = (s) => toDate(s)?.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) || '';
export const fmtDateTime = (s) =>
  toDate(s)?.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) || '';
export const fmtTime = (s) => toDate(s)?.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) || '';

export function timeAgo(s) {
  const d = toDate(s);
  if (!d) return '';
  const sec = Math.round((Date.now() - d.getTime()) / 1000);
  if (sec < 60) return 'just now';
  if (sec < 3600) return `${Math.floor(sec / 60)} min ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} h ago`;
  if (sec < 7 * 86400) return `${Math.floor(sec / 86400)} d ago`;
  return fmtDate(s);
}

// ₹ in lakh / crore for Indian listings.
export function inr(n) {
  if (n === null || n === undefined || n === '') return '—';
  const v = Number(n);
  if (!Number.isFinite(v)) return '—';
  if (v >= 1e7) return `₹${(v / 1e7).toFixed(v % 1e7 ? 2 : 0).replace(/\.?0+$/, '')} Cr`;
  if (v >= 1e5) return `₹${(v / 1e5).toFixed(v % 1e5 ? 2 : 0).replace(/\.?0+$/, '')} L`;
  return `₹${v.toLocaleString('en-IN')}`;
}
export const num = (n) => (n === null || n === undefined ? '—' : Number(n).toLocaleString('en-IN'));

// "2026-12-11T10:30" for <input type="datetime-local"> from an ISO string, and back.
export const toLocalInput = (iso) => {
  const d = toDate(iso);
  if (!d) return '';
  const p = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
export const fromLocalInput = (v) => (v ? new Date(v).toISOString() : '');

export const telLink = (p) => `tel:${p}`;
export const waLink = (p, text = '') => `https://wa.me/${String(p).replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
