import { SITE_URL } from './api';

// After signing in, people who came from the website (Login button, Save,
// Call...) go back to the page they were on. Only website addresses are
// accepted, so the ?next= link cannot send anyone to another site.
const allowed = (() => {
  const set = new Set();
  try {
    const u = new URL(SITE_URL);
    set.add(u.origin);
    set.add(u.origin.replace('://', '://www.'));
  } catch {}
  return set;
})();

export function siteReturn(p) {
  if (typeof p !== 'string' || !/^https?:\/\//i.test(p)) return '';
  try {
    const u = new URL(p);
    return allowed.has(u.origin) ? u.href : '';
  } catch {
    return '';
  }
}

const KEY = 'hq_next';
// Google sign-in leaves the dashboard, so the return address waits here.
export const rememberNext = (p) => {
  try {
    if (p) sessionStorage.setItem(KEY, p);
    else sessionStorage.removeItem(KEY);
  } catch {}
};
export const takeNext = () => {
  try {
    const p = sessionStorage.getItem(KEY) || '';
    sessionStorage.removeItem(KEY);
    return p;
  } catch {
    return '';
  }
};
