// API client. Authentication is an httpOnly session cookie set by the API;
// nothing secret is kept in localStorage. Every request carries X-HQ-Client,
// which the API requires on writes (CSRF guard).

export const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
export const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://homiqueguide.com').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.status = status;
    this.fields = fields || {};
  }
}

async function request(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'X-HQ-Client': '1' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your internet connection.', 0);
  }
  let payload = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }
  if (!res.ok) throw new ApiError(payload?.error || 'Something went wrong. Please try again.', res.status, payload?.fields);
  return payload;
}

export const googleStartUrl = (type, remember) =>
  `${API_BASE}/account/google/start?${new URLSearchParams({ ...(type ? { type } : {}), remember: remember ? '1' : '0' })}`;

export const api = {
  config: () => request('/account/config').then((r) => r.data),
  me: () => request('/account/me').then((r) => r.data),
  sendOtp: (phone, purpose) => request('/account/otp/send', { method: 'POST', body: { phone, purpose } }),
  verifySignupOtp: (phone, code) => request('/account/otp/verify-signup', { method: 'POST', body: { phone, code } }).then((r) => r.data),
  register: (body) => request('/account/register', { method: 'POST', body }).then((r) => r.data),
  login: (email, password, remember) => request('/account/login', { method: 'POST', body: { email, password, remember } }).then((r) => r.data),
  loginOtp: (phone, code, remember) => request('/account/login/otp', { method: 'POST', body: { phone, code, remember } }).then((r) => r.data),
  logout: () => request('/account/logout', { method: 'POST' }),
  logoutAll: () => request('/account/logout-all', { method: 'POST' }),
  forgot: (identifier) => request('/account/password/forgot', { method: 'POST', body: { identifier } }),
  reset: (body) => request('/account/password/reset', { method: 'POST', body }),
  updateMe: (body) => request('/account/me', { method: 'PATCH', body }).then((r) => r.data),
  changePassword: (currentPassword, newPassword) =>
    request('/account/password/change', { method: 'POST', body: { currentPassword, newPassword } }),
  sessions: () => request('/account/sessions').then((r) => r.data),
  revokeSession: (id) => request(`/account/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
