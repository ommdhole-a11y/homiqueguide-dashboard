import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Circle, Mail, Phone, CalendarDays, MonitorSmartphone, ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { roleLabel } from '../lib/roles';

// What each role gets in the next phases. Shown as information, not buttons.
const NEXT = {
  buyer: 'Saved and shortlisted properties, enquiries, site visits and comparisons.',
  tenant: 'Saved rentals, rental enquiries, visits and your rental requirements.',
  owner: 'Listing your property, approval status, views and the leads it receives.',
  agent: 'Your listings, leads pipeline, follow-ups, site visits and deals.',
  broker: 'Your listings, leads pipeline, follow-ups, site visits and deals.',
  agency: 'Team members, lead distribution, inventory and agency reports.',
  developer: 'Projects, unit inventory, bookings, channel partners and sales reports.',
  channel_partner: 'Developer projects, lead registration, bookings and commissions.',
};

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

const formatDate = (s) => (s ? new Date(s.replace(' ', 'T') + 'Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

export default function Overview() {
  const { account } = useAuth();
  const [params] = useSearchParams();
  const [sessions, setSessions] = useState(null);

  useEffect(() => {
    api.sessions().then(setSessions).catch(() => setSessions([]));
  }, []);

  const p = account.profile;
  const checklist = [
    { done: true, label: 'Account created' },
    { done: account.phoneVerified, label: 'Mobile number verified', hint: 'Log in once with Mobile OTP to verify it.' },
    { done: account.emailVerified, label: 'Email verified', hint: 'Confirmed when you sign in with Google or use an emailed reset link.' },
    { done: Boolean(p.city), label: 'City added to profile', to: '/settings/profile' },
    ...(account.isCompany ? [{ done: Boolean(p.companyName && p.reraNumber), label: 'Company and RERA details', to: '/settings/profile' }] : []),
    { done: account.hasPassword, label: 'Password set', to: '/settings/security' },
  ];
  const done = checklist.filter((c) => c.done).length;
  const pct = Math.round((done / checklist.length) * 100);

  return (
    <div className="space-y-6">
      <section className="relative animate-fadeUp overflow-hidden rounded-3xl bg-gradient-to-br from-brand-deep via-[#2E1FA6] to-brand-purple p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <p className="text-sm text-white/70">{greeting()}</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight !text-white sm:text-3xl">
          {params.get('welcome') ? 'Welcome to HomiqueGuide, ' : ''}
          {account.name.split(' ')[0]} 👋
        </h1>
        <p className="mt-2 max-w-xl text-sm text-white/80">
          You are using HomiqueGuide as {account.roles.map(roleLabel).join(', ')}.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {account.roles.map((r) => (
            <span key={r} className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold ring-1 ring-white/25">{roleLabel(r)}</span>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card animate-fadeUp p-6 lg:col-span-2" style={{ animationDelay: '80ms' }}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold">Complete your account</h2>
              <p className="mt-0.5 text-sm text-muted">{done} of {checklist.length} done</p>
            </div>
            <div className="relative h-14 w-14 shrink-0">
              <svg viewBox="0 0 36 36" className="h-14 w-14 -rotate-90">
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="#EEEAFB" strokeWidth="4" />
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="url(#g)" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${pct * 0.974} 100`} className="transition-all duration-700" />
                <defs><linearGradient id="g"><stop offset="0" stopColor="#6633EC" /><stop offset="1" stopColor="#372BD8" /></linearGradient></defs>
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-heading">{pct}%</span>
            </div>
          </div>
          <ul className="mt-5 divide-y divide-slate-100">
            {checklist.map((c) => (
              <li key={c.label} className="flex items-center gap-3 py-3">
                {c.done ? <CheckCircle2 className="h-5 w-5 shrink-0 text-success" /> : <Circle className="h-5 w-5 shrink-0 text-slate-300" />}
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-semibold ${c.done ? 'text-muted line-through decoration-slate-300' : 'text-heading'}`}>{c.label}</p>
                  {!c.done && c.hint && <p className="text-xs text-muted">{c.hint}</p>}
                </div>
                {!c.done && c.to && (
                  <Link to={c.to} className="btn-ghost shrink-0 text-xs">
                    Open <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="card animate-fadeUp p-6" style={{ animationDelay: '140ms' }}>
          <h2 className="text-lg font-bold">Your account</h2>
          <dl className="mt-4 space-y-3.5 text-sm">
            <div className="flex items-center gap-3"><Mail className="h-4 w-4 text-primary" /><dd className="min-w-0 truncate text-heading">{account.email}</dd></div>
            <div className="flex items-center gap-3"><Phone className="h-4 w-4 text-primary" /><dd className="text-heading">{account.phone || 'Not added'}</dd></div>
            <div className="flex items-center gap-3"><CalendarDays className="h-4 w-4 text-primary" /><dd className="text-heading">Member since {formatDate(account.createdAt)}</dd></div>
            <div className="flex items-center gap-3">
              <MonitorSmartphone className="h-4 w-4 text-primary" />
              <dd className="text-heading">
                {sessions === null ? '…' : `${sessions.length} active device${sessions.length === 1 ? '' : 's'}`}{' '}
                <Link to="/settings/security" className="font-semibold text-primary hover:underline">Manage</Link>
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="card flex animate-fadeUp items-start gap-4 p-6" style={{ animationDelay: '200ms' }}>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
          <Sparkles className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-bold">Coming next to your dashboard</h2>
          <p className="mt-1 text-sm text-body">{NEXT[account.primaryRole] || NEXT.buyer}</p>
        </div>
      </section>
    </div>
  );
}
