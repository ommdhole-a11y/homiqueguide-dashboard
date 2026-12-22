import { useCallback, useEffect, useState } from 'react';
import { Laptop, Smartphone, LogOut, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { Alert, Field, GoogleIcon, PasswordInput, PasswordStrength, Spinner } from '../components/ui';
import { WhatsAppCheck, DeleteData } from './AccountSafety';

function describeDevice(ua = '') {
  const mobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Unknown device';
  return { mobile, label: `${browser} on ${os}` };
}

const when = (s) => new Date(s.replace(' ', 'T') + 'Z').toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export default function Security() {
  const { account, setAccount, refresh, config } = useAuth();
  const [pw, setPw] = useState({ current: '', next: '' });
  const [pwMsg, setPwMsg] = useState({});
  const [pwBusy, setPwBusy] = useState(false);
  const [sessions, setSessions] = useState(null);
  const [sessMsg, setSessMsg] = useState('');

  const load = useCallback(() => api.sessions().then(setSessions).catch((e) => setSessMsg(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);

  const changePassword = async (e) => {
    e.preventDefault();
    setPwBusy(true);
    setPwMsg({});
    try {
      await api.changePassword(pw.current, pw.next);
      setPw({ current: '', next: '' });
      setPwMsg({ tone: 'success', text: 'Password updated. Other devices have been signed out.' });
      await refresh();
      load();
    } catch (err) {
      setPwMsg({ tone: 'error', text: err.message });
    } finally {
      setPwBusy(false);
    }
  };

  const revoke = async (s) => {
    setSessMsg('');
    try {
      await api.revokeSession(s.id);
      if (s.current) return setAccount(null);
      load();
    } catch (err) {
      setSessMsg(err.message);
    }
  };

  const logoutAll = async () => {
    if (!window.confirm('Sign out of HomiqueGuide on every device, including this one?')) return;
    await api.logoutAll().catch(() => {});
    setAccount(null);
  };

  return (
    <div className="animate-fadeUp space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Login & security</h1>
        <p className="mt-1 text-sm text-muted">Keep your account safe and see where you are signed in.</p>
      </div>

      <section className="card p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light text-primary"><KeyRound className="h-5 w-5" /></span>
          <div>
            <h2 className="font-bold">{account.hasPassword ? 'Change password' : 'Set a password'}</h2>
            <p className="text-sm text-muted">{account.hasPassword ? 'Changing it signs you out on your other devices.' : 'Add a password so you can also log in with email.'}</p>
          </div>
        </div>
        <form onSubmit={changePassword} className="mt-5 grid gap-4 sm:max-w-xl" noValidate>
          {account.hasPassword && (
            <Field label="Current password" id="current">
              <PasswordInput id="current" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
            </Field>
          )}
          <Field label="New password" id="next">
            <PasswordInput id="next" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
            <PasswordStrength value={pw.next} />
          </Field>
          {pwMsg.text && <Alert tone={pwMsg.tone}>{pwMsg.text}</Alert>}
          <div>
            <button type="submit" className="btn-primary" disabled={pwBusy || !pw.next || (account.hasPassword && !pw.current)}>
              {pwBusy && <Spinner />} {account.hasPassword ? 'Update password' : 'Set password'}
            </button>
          </div>
        </form>
      </section>

      <WhatsAppCheck />

      <section className="card p-6">
        <h2 className="font-bold">Connected accounts</h2>
        <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <GoogleIcon />
            <div>
              <p className="text-sm font-semibold text-heading">Google</p>
              <p className="text-xs text-muted">{account.googleLinked
                  ? 'Connected. You can sign in with Google.'
                  : config?.google
                    ? 'Not connected. Sign in with Google once using this email to connect it.'
                    : 'Google sign-in is being set up and will be available soon.'}</p>
            </div>
          </div>
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${account.googleLinked ? 'bg-success/10 text-success' : 'bg-slate-100 text-muted'}`}>
            {account.googleLinked ? 'Connected' : 'Not connected'}
          </span>
        </div>
      </section>

      <section className="card p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold">Where you are signed in</h2>
            <p className="text-sm text-muted">Sign out of any device you do not recognise.</p>
          </div>
          <button type="button" className="btn-danger" onClick={logoutAll}>
            <LogOut className="h-4 w-4" /> Log out of all devices
          </button>
        </div>
        {sessMsg && <div className="mt-4"><Alert>{sessMsg}</Alert></div>}
        <ul className="mt-5 divide-y divide-slate-100">
          {sessions === null && <li className="py-4 text-sm text-muted"><Spinner /> Loading…</li>}
          {sessions?.map((s) => {
            const d = describeDevice(s.userAgent);
            const Icon = d.mobile ? Smartphone : Laptop;
            return (
              <li key={s.id} className="flex items-center gap-4 py-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-heading"><Icon className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-heading">
                    {d.label}
                    {s.current && <span className="rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-semibold text-success">This device</span>}
                  </p>
                  <p className="text-xs text-muted">Last active {when(s.lastSeenAt)} · Signed in {when(s.createdAt)}{s.ip ? ` · IP ${s.ip}` : ''}</p>
                </div>
                <button type="button" onClick={() => revoke(s)} className="btn-ghost shrink-0 text-xs text-danger hover:bg-danger/5">
                  {s.current ? 'Log out' : 'Sign out'}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <DeleteData />
    </div>
  );
}
