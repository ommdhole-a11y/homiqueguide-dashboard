import { Link } from 'react-router-dom';
import { ShieldCheck, BarChart3, Users, ArrowLeft } from 'lucide-react';
import { Logo } from '../components/ui';
import { SITE_URL } from '../lib/api';

const POINTS = [
  { Icon: ShieldCheck, title: 'Secure by design', text: 'Encrypted passwords and private, revocable sessions.' },
  { Icon: Users, title: 'Built for your role', text: 'Separate tools for buyers, owners, agents and builders.' },
  { Icon: BarChart3, title: 'One place for everything', text: 'Listings, leads, site visits and reports.' },
];

export default function AuthLayout({ title, subtitle, children, wide = false }) {
  return (
    <div className="flex min-h-screen bg-white">
      <aside className="sticky top-0 hidden h-screen w-[44%] max-w-[620px] overflow-hidden bg-gradient-to-br from-brand-deep via-[#2A1C9A] to-brand-purple p-12 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-purple/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-brand-blue/30 blur-3xl" />
        <svg className="pointer-events-none absolute inset-x-0 bottom-0 w-full text-white/[0.06]" viewBox="0 0 600 220" preserveAspectRatio="none" aria-hidden="true">
          <path fill="currentColor" d="M0 220V150h40v-40h30v40h20V90h50v130h20V60h60v160h20v-90h40v90h30V40h70v180h20v-110h50v110h30V80h60v140h60z" />
        </svg>
        <a href={SITE_URL} className="relative"><Logo white className="h-10" /></a>
        <div className="relative mt-auto mb-auto pt-16">
          <h2 className="max-w-md text-[38px] font-extrabold leading-[1.15] tracking-tight text-white">
            Your real estate work, <span className="bg-gradient-to-r from-[#C4B5FD] to-white bg-clip-text text-transparent">organised.</span>
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/75">
            For buyers, owners, agents, agencies and developers across India, the UK and the US.
          </p>
          <ul className="mt-10 space-y-5">
            {POINTS.map(({ Icon, title, text }, i) => (
              <li key={title} className="flex animate-fadeUp gap-4" style={{ animationDelay: `${150 + i * 120}ms` }}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15 backdrop-blur">
                  <Icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-semibold text-white">{title}</span>
                  <span className="block text-sm text-white/70">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/50">© {new Date().getFullYear()} HomiqueGuide</p>
      </aside>

      <main className="flex flex-1 flex-col">
        <div className="flex items-center justify-between px-5 py-5 sm:px-10">
          <a href={SITE_URL} className="lg:hidden"><Logo className="h-8" /></a>
          <a href={SITE_URL} className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary">
            <ArrowLeft className="h-4 w-4" /> Back to website
          </a>
        </div>
        <div className="flex flex-1 items-start justify-center px-5 pb-12 pt-2 sm:px-10 sm:pt-6">
          <div className={`w-full ${wide ? 'max-w-[600px]' : 'max-w-[440px]'} animate-fadeUp`}>
            {title && <h1 className="text-[28px] font-extrabold tracking-tight sm:text-[32px]">{title}</h1>}
            {subtitle && <p className="mt-2 text-[15px] text-muted">{subtitle}</p>}
            <div className="mt-7">{children}</div>
          </div>
        </div>
        <footer className="px-5 pb-6 text-center text-xs text-muted sm:px-10">
          <a className="hover:text-primary" href={`${SITE_URL}/terms-of-service`}>Terms</a>
          <span className="mx-2">·</span>
          <a className="hover:text-primary" href={`${SITE_URL}/privacy-policy`}>Privacy</a>
          <span className="mx-2">·</span>
          <Link className="hover:text-primary" to="/login">Log in</Link>
        </footer>
      </main>
    </div>
  );
}
