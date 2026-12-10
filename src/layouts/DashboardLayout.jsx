import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, UserRound, ShieldCheck, LogOut, Menu, X, ChevronDown, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Logo } from '../components/ui';
import { roleLabel } from '../lib/roles';
import { SITE_URL } from '../lib/api';

// Only modules that work today appear here; each phase adds its own items.
const NAV = [
  { to: '/', label: 'Overview', Icon: LayoutDashboard, end: true },
  { to: '/settings/profile', label: 'Profile', Icon: UserRound },
  { to: '/settings/security', label: 'Login & security', Icon: ShieldCheck },
];

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

function Sidebar({ onNavigate }) {
  const { account, logout } = useAuth();
  return (
    <div className="flex h-full flex-col">
      <div className="px-6 pb-6 pt-6">
        <Logo className="h-9" />
      </div>
      <div className="mx-4 mb-5 rounded-2xl bg-gradient-to-br from-primary-light to-white p-3.5 ring-1 ring-primary/10">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Signed in as</p>
        <p className="mt-0.5 truncate font-bold text-heading">{account.isCompany && account.profile.companyName ? account.profile.companyName : account.name}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {account.roles.map((r) => (
            <span key={r} className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-white">{roleLabel(r)}</span>
          ))}
        </div>
      </div>
      <nav className="flex-1 space-y-1 px-3" aria-label="Dashboard">
        {NAV.map(({ to, label, Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                isActive ? 'bg-primary text-white shadow-md shadow-primary/25' : 'text-body hover:bg-primary-light hover:text-primary'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px]" /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-1 p-4">
        <button type="button" onClick={logout} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-danger hover:bg-danger/5 lg:hidden">
          <LogOut className="h-4 w-4" /> Log out
        </button>
        <a href={SITE_URL} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-muted hover:bg-slate-100 hover:text-heading">
          <ExternalLink className="h-4 w-4" /> Go to website
        </a>
      </div>
    </div>
  );
}

function UserMenu() {
  const { account, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2.5 transition hover:bg-slate-100"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-purple to-brand-indigo text-sm font-bold text-white">
          {initials(account.name)}
        </span>
        <span className="hidden text-left sm:block">
          <span className="block max-w-[160px] truncate text-sm font-semibold text-heading">{account.name}</span>
          <span className="block text-xs text-muted">{roleLabel(account.primaryRole)}</span>
        </span>
        <ChevronDown className="h-4 w-4 text-muted" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-2 w-60 animate-fadeUp overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-lift">
          <div className="border-b border-slate-100 px-4 py-2.5">
            <p className="truncate text-sm font-semibold text-heading">{account.name}</p>
            <p className="truncate text-xs text-muted">{account.email}</p>
          </div>
          <NavLink role="menuitem" to="/settings/profile" onClick={() => setOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-body hover:bg-primary-light hover:text-primary">
            <UserRound className="h-4 w-4" /> Profile
          </NavLink>
          <NavLink role="menuitem" to="/settings/security" onClick={() => setOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-body hover:bg-primary-light hover:text-primary">
            <ShieldCheck className="h-4 w-4" /> Login & security
          </NavLink>
          <button role="menuitem" type="button" onClick={logout} className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-danger hover:bg-danger/5">
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

export default function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setMobileOpen(false), [location.pathname]);

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-slate-200/70 bg-white lg:block">
        <Sidebar />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button className="absolute inset-0 bg-brand-deep/40 backdrop-blur-sm" aria-label="Close menu" onClick={() => setMobileOpen(false)} />
          <aside className="relative h-full w-72 max-w-[85%] animate-fadeUp bg-white shadow-2xl">
            <button className="absolute right-3 top-5 rounded-lg p-2 text-muted hover:bg-slate-100" onClick={() => setMobileOpen(false)} aria-label="Close menu">
              <X className="h-5 w-5" />
            </button>
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b border-slate-200/70 bg-white/85 px-4 backdrop-blur sm:px-6">
          <button className="rounded-lg p-2 text-heading hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <span className="lg:hidden"><Logo className="h-7" /></span>
          <div className="ml-auto"><UserMenu /></div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
