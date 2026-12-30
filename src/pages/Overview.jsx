import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Circle, ArrowRight, Building, Users2, CalendarDays, ListChecks, Eye, Heart, MessageSquareText, HardHat, Wallet, Plus, Mic, Download, ExternalLink, Share2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { API_BASE, app, SITE_URL } from '../lib/api';
import { inr } from '../lib/format';
import { mainRole, roleLabel, sectionsFor } from '../lib/roles';
import { Card, Stat, Loading, ErrorBox, useLoad, BarChart, HBars } from '../components/kit';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

function Checklist({ account }) {
  const p = account.profile;
  const items = [
    { done: account.phoneVerified, label: 'Mobile number verified', hint: 'Log in once with Mobile OTP to verify it.' },
    { done: Boolean(p.avatarUrl), label: 'Profile photo or logo added', to: '/settings/profile' },
    { done: Boolean(p.city), label: 'City added to profile', to: '/settings/profile' },
    { done: account.hasPassword, label: 'Password set', to: '/settings/security' },
    ...(['agent', 'broker', 'agency', 'developer', 'channel_partner'].some((r) => account.roles.includes(r))
      ? [{ done: account.verified || account.organizations.some((o) => o.verified), label: 'RERA verification', to: '/settings/verification' }]
      : []),
  ];
  const open = items.filter((c) => !c.done);
  if (!open.length) return null;
  return (
    <Card title="Finish setting up" subtitle={`${items.length - open.length} of ${items.length} done`}>
      <ul className="divide-y divide-slate-100">
        {items.map((c) => (
          <li key={c.label} className="flex items-center gap-3 py-2.5">
            {c.done ? <CheckCircle2 className="h-5 w-5 shrink-0 text-success" /> : <Circle className="h-5 w-5 shrink-0 text-slate-300" />}
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-semibold ${c.done ? 'text-muted line-through decoration-slate-300' : 'text-heading'}`}>{c.label}</p>
              {!c.done && c.hint && <p className="text-xs text-muted">{c.hint}</p>}
            </div>
            {!c.done && c.to && <Link to={c.to} className="btn-ghost shrink-0 text-xs">Open <ArrowRight className="h-3.5 w-3.5" /></Link>}
          </li>
        ))}
      </ul>
    </Card>
  );
}

// The builder's own page as a QR code: show it, share it or print it.
function BuilderQr({ b }) {
  const file = (name, get) => `${API_BASE}/public/india/builders/${b.slug}/${name}?${get ? 'download=1&' : ''}v=${encodeURIComponent(b.updatedAt)}`;
  const page = `${SITE_URL}/builders/${b.slug}`;
  const btn = 'px-3 py-2 text-xs';
  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-white p-4 text-body shadow-xl shadow-black/20 sm:flex-row sm:items-center">
      <img src={file('qr-code.png')} width="144" height="144" alt={`QR code of the ${b.name} page`} className="mx-auto h-36 w-36 shrink-0 rounded-xl border border-slate-200 sm:mx-0" />
      <div className="min-w-0">
        <h2 className="break-words text-base font-extrabold text-heading">Your page QR</h2>
        <p className="mt-1 text-sm">Buyers scan it and see {b.projects === 1 ? 'your project' : `all ${b.projects || 'your'} projects`} with prices and your number.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href={file('qr.png', true)} className={`${btn} btn-primary`}><Download aria-hidden="true" className="h-4 w-4" /> QR card</a>
          <a href={file('qr.pdf', true)} className={`${btn} btn-outline`}><Download aria-hidden="true" className="h-4 w-4" /> PDF to print</a>
          <a href={`https://wa.me/?text=${encodeURIComponent(`${b.name}: see our projects, prices and photos\n${page}`)}`} target="_blank" rel="noopener noreferrer" className={`${btn} btn-outline`}><Share2 aria-hidden="true" className="h-4 w-4" /> WhatsApp</a>
          <a href={page} target="_blank" rel="noopener noreferrer" className={`${btn} btn-outline`}><ExternalLink aria-hidden="true" className="h-4 w-4" /> Open page</a>
        </div>
      </div>
    </div>
  );
}

export default function Overview() {
  const { account } = useAuth();
  const [params] = useSearchParams();
  const s = sectionsFor(account);
  const { data, error, loading, reload } = useLoad(() => app.get('/analytics/overview', { days: 30 }).then((r) => r.data), [account.id]);

  const hero = (
    <section className="relative animate-fadeUp overflow-hidden rounded-3xl bg-gradient-to-br from-brand-deep via-[#2E1FA6] to-brand-purple p-6 text-white sm:p-8">
      <div className={data?.builderPage ? 'grid items-center gap-6 xl:grid-cols-[1fr_minmax(0,460px)]' : ''}>
      <div className="min-w-0">
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
      <p className="text-sm text-white/70">{greeting()}</p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-tight !text-white sm:text-3xl">
        {params.get('welcome') ? 'Welcome to HomiqueGuide, ' : ''}{account.name.split(' ')[0]} 👋
      </h1>
      <p className="mt-2 max-w-xl text-sm text-white/80">{roleLabel(mainRole(account))}{account.organizations.length ? ` · ${account.organizations.map((o) => o.name).join(', ')}` : ''}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {s.has('properties') && <Link to="/properties/new" className="btn bg-white text-primary-deep hover:bg-white/90"><Plus className="h-4 w-4" /> Post a property</Link>}
        {s.has('properties') && <a href={`${SITE_URL}/list-property-with-ai`} className="btn bg-white/15 text-white ring-1 ring-white/40 hover:bg-white/25"><Mic className="h-4 w-4" /> List by voice <span className="rounded bg-emerald-400 px-1.5 text-[10px] font-bold uppercase text-emerald-950">New</span></a>}
        {s.has('saved') && <a href={`${SITE_URL}/properties`} className="btn bg-white text-primary-deep hover:bg-white/90">Browse properties</a>}
        {s.has('partnerProjects') && <Link to="/partner" className="btn bg-white text-primary-deep hover:bg-white/90">Register a buyer</Link>}
      </div>
      </div>
      {data?.builderPage && <BuilderQr b={data.builderPage} />}
      </div>
    </section>
  );

  if (loading && !data) return <div className="space-y-6">{hero}<Loading /></div>;
  if (error) return <div className="space-y-6">{hero}<ErrorBox error={error} onRetry={reload} /></div>;
  const d = data;
  const sum = (k) => d.series.reduce((t, x) => t + x[k], 0);
  const commission = (st) => d.partner.commissions.find((c) => c.status === st)?.amount || 0;
  const unit = (st) => d.developer?.units.find((u) => u.status === st)?.n || 0;

  return (
    <div className="space-y-6">
      {hero}

      {s.has('saved') && (
        <div className="grid grid-cols-3 gap-3">
          <Link to="/saved"><Stat label="Saved properties" value={d.buyer.saved} Icon={Heart} /></Link>
          <Link to="/enquiries"><Stat label="Enquiries" value={d.buyer.enquiries} Icon={MessageSquareText} tone="blue" /></Link>
          <Link to="/enquiries"><Stat label="Upcoming visits" value={d.buyer.visits} Icon={CalendarDays} tone="green" /></Link>
        </div>
      )}

      {s.has('leads') && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Link to="/properties?state=live"><Stat label="Live listings" value={d.listings.live || 0} hint={`${d.listings.in_review || 0} in review · ${d.listings.drafts || 0} drafts`} Icon={Building} /></Link>
            <Link to="/leads"><Stat label="Leads this week" value={d.leads.this_week || 0} hint={`${d.leads.total || 0} total`} Icon={Users2} tone="amber" /></Link>
            <Link to="/visits"><Stat label="Upcoming visits" value={d.visitsUpcoming} Icon={CalendarDays} tone="green" /></Link>
            <Link to="/follow-ups"><Stat label="Overdue follow-ups" value={d.followUpsOverdue} Icon={ListChecks} tone={d.followUpsOverdue ? 'red' : 'blue'} /></Link>
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            <Card title="Leads, last 30 days" className="lg:col-span-2" actions={<span className="inline-flex items-center gap-1 text-xs text-muted"><Eye className="h-3.5 w-3.5" /> {sum('views')} views</span>}>
              <BarChart data={d.series.map((x) => ({ day: x.day.slice(5), leads: x.leads }))} labelKey="day" valueKey="leads" />
            </Card>
            <Card title="Pipeline" actions={<Link to="/leads?view=board" className="text-xs font-semibold text-primary">Board</Link>}><HBars rows={d.leads.byStage} /></Card>
          </div>
        </>
      )}

      {s.has('projects') && d.developer && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Link to="/projects"><Stat label="Projects" value={d.developer.projects} Icon={HardHat} /></Link>
          <Stat label="Units available" value={unit('available')} tone="green" />
          <Stat label="Units booked / sold" value={unit('booked') + unit('sold')} tone="amber" />
          <Stat label="Booking value" value={inr(d.developer.bookings.value)} hint={`${d.developer.bookings.n} bookings`} tone="blue" />
        </div>
      )}

      {s.has('partnerProjects') && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Link to="/partner/leads"><Stat label="Leads registered" value={d.partner.leads} Icon={Users2} /></Link>
          <Stat label="Bookings" value={d.partner.bookings} tone="green" />
          <Link to="/partner/commissions"><Stat label="Commission pending" value={inr(commission('pending') + commission('approved'))} Icon={Wallet} tone="amber" /></Link>
          <Link to="/partner/commissions"><Stat label="Commission paid" value={inr(commission('paid'))} tone="green" /></Link>
        </div>
      )}

      {s.has('packages') && (d.listings.live || 0) > 0 && (
        <Card title="Get more people to see your listing" subtitle="Listing is free. A package adds a featured place at the top." actions={<Link to="/packages" className="btn-primary text-xs">See packages</Link>} />
      )}

      <Checklist account={account} />
    </div>
  );
}
