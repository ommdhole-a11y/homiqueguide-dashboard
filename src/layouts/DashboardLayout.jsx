import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, UserRound, ShieldCheck, LogOut, Menu, X, ChevronDown, ExternalLink, Building, Users2, CalendarDays,
  BellRing, Bell, BarChart3, Heart, MessageSquareText, UsersRound, HardHat, Handshake, Wallet, BadgeCheck, ListChecks,
  Repeat, Check, MessagesSquare, CalendarCheck, BellPlus, Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Logo } from '../components/ui';
import { roleLabel, sectionsFor } from '../lib/roles';
import { SITE_URL, app } from '../lib/api';

// Every item maps to a section; sectionsFor() decides which ones a role sees.
const NAV = [
  { key: 'overview', to: '/', label: 'Overview', Icon: LayoutDashboard, end: true },
  { key: 'saved', to: '/saved', label: 'Saved properties', Icon: Heart },
  { key: 'enquiries', to: '/enquiries', label: 'My enquiries', Icon: MessageSquareText },
  { key: 'myVisits', to: '/my-visits', label: 'My visits', Icon: CalendarCheck },
  { key: 'searches', to: '/searches', label: 'Saved searches', Icon: BellPlus },
  { key: 'properties', to: '/properties', label: 'My properties', Icon: Building },
  { key: 'leads', to: '/leads', label: 'Leads', Icon: Users2 },
  { key: 'visits', to: '/visits', label: 'Site visits', Icon: CalendarDays },
  { key: 'followups', to: '/follow-ups', label: 'Follow-ups', Icon: ListChecks },
  { key: 'messages', to: '/messages', label: 'Messages', Icon: MessagesSquare },
  { key: 'analytics', to: '/analytics', label: 'Analytics', Icon: BarChart3 },
  { key: 'packages', to: '/packages', label: 'Packages', Icon: Sparkles },
  { key: 'team', to: '/team', label: 'Team', Icon: UsersRound },
  { key: 'projects', to: '/projects', label: 'Projects', Icon: HardHat },
  { key: 'partners', to: '/partners', label: 'Channel partners', Icon: Handshake },
  { key: 'partnerProjects', to: '/partner', label: 'Developer projects', Icon: HardHat },
  { key: 'partnerLeads', to: '/partner/leads', label: 'My registered leads', Icon: Users2 },
  { key: 'partnerCommissions', to: '/partner/commissions', label: 'Commissions', Icon: Wallet },
  { key: 'notifications', to: '/notifications', label: 'Notifications', Icon: BellRing },
];
const SETTINGS = [
  { key: 'profile', to: '/settings/profile', label: 'Profile & roles', Icon: UserRound },
  { key: 'verification', to: '/settings/verification', label: 'Verification', Icon: BadgeCheck },
  { key: 'security', to: '/settings/security', label: 'Login & security', Icon: ShieldCheck },
];

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

function NavItem({ to, label, Icon, end, onNavigate, badge }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) =>
        `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
          isActive ? 'bg-primary text-white shadow-md shadow-primary/25' : 'text-body hover:bg-primary-light hover:text-primary'
        }`
      }
    >
      <Icon className="h-[18px] w-[18px] shrink-0" />
      <span className="flex-1 truncate">{label}</span>
      {badge > 0 && <span className="rounded-full bg-danger px-1.5 text-[11px] font-bold text-white">{badge > 99 ? '99+' : badge}</span>}
    </NavLink>
  );
}

function Sidebar({ onNavigate, unread }) {
  const { account, logout } = useAuth();
  const sections = sectionsFor(account);
  const company = account.organizations?.[0];
  return (
    <div className="flex h-full flex-col">
      <div className="px-6 pb-5 pt-6">
        <Logo className="h-9" />
      </div>
      <div className="mx-4 mb-4 rounded-2xl bg-gradient-to-br from-primary-light to-white p-3.5 ring-1 ring-primary/10">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Signed in as</p>
        <p className="mt-0.5 truncate font-bold text-heading">{company && ['agency', 'developer'].includes(account.activeRole) ? company.name : account.name}</p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-white">{roleLabel(account.activeRole)}</span>
          {(account.verified || company?.verified) && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-semibold text-success">
              <BadgeCheck className="h-3 w-3" /> Verified
            </span>
          )}
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-3" aria-label="Dashboard">
        {NAV.filter((n) => sections.has(n.key)).map((n) => (
          <NavItem key={n.key} to={n.to} label={n.label} Icon={n.Icon} end={n.end} onNavigate={onNavigate} badge={n.key === 'notifications' ? unread : 0} />
        ))}
        <p className="px-3.5 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-muted">Settings</p>
        {SETTINGS.filter((n) => n.key !== 'verification' || sections.has('verification')).map((n) => (
          <NavItem key={n.key} to={n.to} label={n.label} Icon={n.Icon} end={n.end} onNavigate={onNavigate} />
        ))}
      </nav>
      <div className="space-y-1 border-t border-slate-100 p-4">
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

function useOutside(ref, close) {
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && close();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [ref, close]);
}

function RoleSwitcher() {
  const { account, setAccount } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  useOutside(ref, useCallback(() => setOpen(false), []));
  if (account.roles.length < 2) return null;
  const pick = async (role) => {
    setBusy(true);
    try {
      setAccount((await app.patch('/active-role', { role })).data);
      setOpen(false);
      navigate('/');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="btn-outline px-3 py-2" aria-haspopup="menu" aria-expanded={open}>
        <Repeat className="h-4 w-4" /> <span className="hidden sm:inline">{roleLabel(account.activeRole)}</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-2 w-56 animate-fadeUp rounded-2xl border border-slate-200 bg-white py-1.5 shadow-lift">
          <p className="px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Switch role</p>
          {account.roles.map((r) => (
            <button key={r} role="menuitem" disabled={busy} onClick={() => pick(r)} className="flex w-full items-center justify-between px-4 py-2 text-sm hover:bg-primary-light hover:text-primary">
              {roleLabel(r)} {r === account.activeRole && <Check className="h-4 w-4 text-primary" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const { account, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useOutside(ref, useCallback(() => setOpen(false), []));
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
        <span className="hidden text-left md:block">
          <span className="block max-w-[160px] truncate text-sm font-semibold text-heading">{account.name}</span>
          <span className="block text-xs text-muted">{roleLabel(account.activeRole)}</span>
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
            <UserRound className="h-4 w-4" /> Profile & roles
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

// Phones: the four most used sections plus "Menu" sit at the bottom of the screen.
function BottomNav({ unread, onMenu }) {
  const { account } = useAuth();
  const sections = sectionsFor(account);
  const pick = (keys) => NAV.find((n) => keys.includes(n.key) && sections.has(n.key));
  const items = [
    NAV[0],
    pick(['properties', 'saved', 'partnerProjects']),
    pick(['leads', 'enquiries', 'partnerLeads']),
    NAV.find((n) => n.key === 'notifications'),
  ].filter(Boolean);
  const short = { 'Saved properties': 'Saved', 'My enquiries': 'Enquiries', 'My properties': 'Properties', 'Developer projects': 'Projects', 'My registered leads': 'Leads', Notifications: 'Alerts' };
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Quick links">
      <div className="mx-auto grid max-w-lg" style={{ gridTemplateColumns: `repeat(${items.length + 1}, minmax(0, 1fr))` }}>
        {items.map(({ key, to, label, Icon, end }) => (
          <NavLink key={key} to={to} end={end} className={({ isActive }) => `relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${isActive ? 'text-primary' : 'text-muted'}`}>
            <Icon className="h-5 w-5" />
            {short[label] || label}
            {key === 'notifications' && unread > 0 && <span className="absolute right-1/4 top-1.5 h-2 w-2 rounded-full bg-danger" />}
          </NavLink>
        ))}
        <button type="button" onClick={onMenu} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold text-muted">
          <Menu className="h-5 w-5" /> Menu
        </button>
      </div>
    </nav>
  );
}

export default function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const location = useLocation();
  useEffect(() => setMobileOpen(false), [location.pathname]);

  // Unread count: on every page change and every minute while the tab is open.
  useEffect(() => {
    let alive = true;
    const load = () => app.get('/notifications/count').then((r) => alive && setUnread(r.data)).catch(() => {});
    load();
    const t = setInterval(() => document.visibilityState === 'visible' && load(), 60_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-slate-200/70 bg-white lg:block">
        <Sidebar unread={unread} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button className="absolute inset-0 bg-brand-deep/40 backdrop-blur-sm" aria-label="Close menu" onClick={() => setMobileOpen(false)} />
          <aside className="relative h-full w-72 max-w-[85%] animate-fadeUp bg-white shadow-2xl">
            <button className="absolute right-3 top-5 rounded-lg p-2 text-muted hover:bg-slate-100" onClick={() => setMobileOpen(false)} aria-label="Close menu">
              <X className="h-5 w-5" />
            </button>
            <Sidebar unread={unread} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-2 border-b border-slate-200/70 bg-white/85 px-4 backdrop-blur sm:px-6">
          <button className="rounded-lg p-2 text-heading hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <span className="lg:hidden"><Logo className="h-7" /></span>
          <div className="ml-auto flex items-center gap-2">
            <RoleSwitcher />
            <Link to="/notifications" className="relative rounded-full p-2 text-heading hover:bg-slate-100" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
              <Bell className="h-5 w-5" />
              {unread > 0 && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-danger ring-2 ring-white" />}
            </Link>
            <UserMenu />
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 pb-24 pt-5 sm:px-6 sm:pt-8 lg:pb-8">
          <Outlet />
        </main>
        <BottomNav unread={unread} onMenu={() => setMobileOpen(true)} />
      </div>
    </div>
  );
}
