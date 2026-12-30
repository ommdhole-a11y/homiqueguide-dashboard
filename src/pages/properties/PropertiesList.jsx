import { PURPOSE_LABELS, priceText } from '../../listing-form/options';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Building, Search, Eye, Users2, MoreHorizontal, ExternalLink, Pause, Play, Copy, Trash2, BadgeCheck, Pencil, Mic, Heart, Share2, MessageCircle, Phone, Lightbulb, QrCode } from 'lucide-react';
import { API_BASE, app, fileUrl, SITE_URL } from '../../lib/api';
import { timeAgo } from '../../lib/format';
import { STATE, publicUrl } from '../../lib/listing';
import { PageHeader, Badge, Empty, Loading, Tabs, Pager, useLoad, ErrorBox, Modal } from '../../components/kit';
import { Alert } from '../../components/ui';
import PromotePopup from '../../components/PromotePopup';

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'live', label: 'Live' },
  { value: 'in_review', label: 'In review' },
  { value: 'draft', label: 'Drafts' },
  { value: 'paused', label: 'Paused' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'sold', label: 'Sold' },
];

function Actions({ p, onDone, onError }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [card, setCard] = useState(false);
  const navigate = useNavigate();
  const act = async (fn) => {
    setOpen(false);
    try {
      await fn();
      onDone();
    } catch (e) {
      onError(e.message);
    }
  };
  if (!p.canEdit) return null;
  const locked = ['in_review', 'sold'].includes(p.state);
  return (
    <div className="relative flex flex-wrap items-center gap-2">
      {p.state === 'live' && <a href={publicUrl(p)} target="_blank" rel="noreferrer" className="btn-outline px-3 py-2 text-xs"><ExternalLink className="h-4 w-4" /> View</a>}
      {p.state === 'live' && (!p.region || p.region === 'India') && <button className="btn-outline px-3 py-2 text-xs" onClick={() => setCard(true)}><QrCode className="h-4 w-4" /> QR card</button>}
      <Link to={`/properties/${p.id}`} className="btn-outline px-3 py-2 text-xs"><Pencil className="h-4 w-4" /> {locked ? 'Details' : 'Edit'}</Link>
      <button className="btn-outline px-3 py-2 text-xs text-danger hover:border-danger/40 hover:bg-danger/5" onClick={() => setConfirm(true)}><Trash2 className="h-4 w-4" /> Delete</button>
      <button className="btn-outline px-2.5 py-2" onClick={() => setOpen((o) => !o)} aria-label={`More for ${p.title}`} aria-haspopup="menu">
        <MoreHorizontal className="h-5 w-5" />
      </button>
      {open && (
        <>
          <button className="fixed inset-0 z-20 cursor-default" aria-hidden="true" tabIndex={-1} onClick={() => setOpen(false)} />
          <div role="menu" className="absolute right-0 top-full z-30 mt-1 w-52 rounded-xl border border-slate-200 bg-white py-1 text-sm shadow-lift">
            <button role="menuitem" className="menu-item" onClick={() => navigate(`/properties/${p.id}/tools`)}><Lightbulb className="h-4 w-4" /> Tips, visits, papers</button>
            {p.state === 'live' && <button role="menuitem" className="menu-item" onClick={() => act(() => app.post(`/properties/${p.id}/pause`))}><Pause className="h-4 w-4" /> Pause</button>}
            {p.state === 'paused' && <button role="menuitem" className="menu-item" onClick={() => act(() => app.post(`/properties/${p.id}/resume`))}><Play className="h-4 w-4" /> Resume</button>}
            {['live', 'paused'].includes(p.state) && <button role="menuitem" className="menu-item" onClick={() => act(() => app.post(`/properties/${p.id}/mark-sold`))}><BadgeCheck className="h-4 w-4" /> Mark as {p.purpose === 'rent' ? 'rented' : 'sold'}</button>}
            <button role="menuitem" className="menu-item" onClick={() => act(async () => navigate(`/properties/${(await app.post(`/properties/${p.id}/duplicate`)).data.id}`))}><Copy className="h-4 w-4" /> Duplicate</button>
          </div>
        </>
      )}
      <Modal open={card} onClose={() => setCard(false)} title="QR card"><QrCard p={p} /></Modal>
      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Delete this listing?"
        footer={
          <>
            <button className="btn-outline" onClick={() => setConfirm(false)}>Cancel</button>
            <button className="btn-danger" onClick={() => { setConfirm(false); act(() => app.del(`/properties/${p.id}`)); }}>Delete listing</button>
          </>
        }
      >
        <p className="text-sm text-body">“{p.title}” will be removed from the website and your list. Its leads stay in your Leads page.</p>
      </Modal>
    </div>
  );
}

// A printable card whose code opens all live listings of this lister.
function QrCard({ p }) {
  const file = (name, get) => `${API_BASE}/public/india/properties/${p.slug}/${name}?${get ? 'download=1&' : ''}v=${encodeURIComponent(p.updatedAt || '')}`;
  return (
    <div className="text-center">
      <img src={file('qr.png')} width="1240" height="1754" alt={`QR card of ${p.title}`} className="mx-auto h-auto w-full max-w-[260px] rounded-lg border border-slate-200" />
      <p className="mt-4 text-sm text-body">Put it on a board, a leaflet or WhatsApp. Buyers scan it and see all your live properties with photos and prices, this one first.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <a href={file('qr.png', true)} className="btn-primary">Download image</a>
        <a href={file('qr.pdf', true)} className="btn-outline">PDF to print</a>
      </div>
    </div>
  );
}

export default function PropertiesList() {
  const [params, setParams] = useSearchParams();
  const [state, setState] = useState(params.get('state') || '');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState('');
  const { data, error, loading, reload } = useLoad(() => app.get('/properties', { state, q: search, page, limit: 20 }), [state, search, page]);

  // ?promote=<id> comes from the "your listing is live" notification or WhatsApp message.
  const [offer, setOffer] = useState(null);
  const promote = params.get('promote');
  const endOffer = () => { setOffer(null); setParams((q) => { q.delete('promote'); return q; }, { replace: true }); };
  useEffect(() => {
    if (promote) app.post(`/properties/${promote}/recommend`, { again: true }).then((r) => (r.data ? setOffer(r.data) : endOffer())).catch(endOffer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [promote]);

  return (
    <div>
      {offer && <PromotePopup first={offer} live onDone={endOffer} />}
      <PageHeader
        title="My properties"
        subtitle="Create listings, send them for review and track how they perform."
        actions={<div className="flex flex-wrap gap-2"><a href={`${SITE_URL}/list-property-with-ai`} className="btn-outline"><Mic className="h-4 w-4" /> List by voice</a><Link to="/properties/new" className="btn-primary"><Plus className="h-4 w-4" /> Post a property</Link></div>}
      />
      <Tabs tabs={FILTERS} value={state} onChange={(v) => { setState(v); setPage(1); }} />
      <form className="relative mb-4 max-w-md" onSubmit={(e) => { e.preventDefault(); setSearch(q); setPage(1); }}>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input className="input pl-10" placeholder="Search title, locality or city" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search listings" />
      </form>
      {actionError && <div className="mb-4"><Alert>{actionError}</Alert></div>}
      <div className="card overflow-hidden">
        {loading && !data ? (
          <Loading />
        ) : error ? (
          <div className="p-5"><ErrorBox error={error} onRetry={reload} /></div>
        ) : !data.data.length ? (
          <Empty Icon={Building} title={state || search ? 'No listings match' : 'No listings yet'} action={!state && !search && <Link to="/properties/new" className="btn-primary"><Plus className="h-4 w-4" /> Post your first property</Link>}>
            {!state && !search && <>Add photos, price and details. Our team reviews each listing before it goes live. Or <a href={`${SITE_URL}/list-property-with-ai`} className="font-semibold text-primary hover:underline">list it just by talking</a>, in Hindi or English.</>}
          </Empty>
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {data.data.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-4 px-4 py-4 sm:px-5 lg:flex-nowrap">
                  <Open p={p} className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                    {p.coverUrl ? <img src={fileUrl(p.coverUrl.replace('.webp', '-640.webp'))} alt="" className="h-full w-full object-contain" loading="lazy" onError={(e) => { e.currentTarget.src = fileUrl(p.coverUrl); }} /> : <Building className="m-auto mt-6 h-6 w-6 text-slate-300" />}
                  </Open>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Open p={p} className="line-clamp-2 font-semibold text-heading hover:text-primary">{p.title}</Open>
                      <Badge tone={STATE[p.state]?.tone}>{STATE[p.state]?.label || p.state}</Badge>
                    </div>
                    <p className="mt-0.5 truncate text-[13px] text-muted">
                      {[p.locality, p.city].filter(Boolean).join(', ') || 'Location not set'} · {PURPOSE_LABELS[p.purpose] || 'Sell'} · {priceText(p)}
                    </p>
                    <p className="mt-1 flex flex-wrap gap-x-4 text-xs text-muted">
                      <span>Updated {timeAgo(p.updatedAt)}</span>
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {p.featured && <Badge tone="purple">Featured</Badge>}
                      <Stat Icon={Eye} n={p.stats?.views ?? p.views} label="views" tone="text-primary" />
                      <Stat Icon={Heart} n={p.stats?.saves} label="saves" tone="text-rose-500" />
                      <Stat Icon={Share2} n={p.stats?.shares} label="shares" tone="text-sky-600" />
                      <Stat Icon={MessageCircle} n={p.stats?.whatsapp} label="WhatsApp" tone="text-emerald-600" />
                      <Stat Icon={Phone} n={p.stats?.calls} label="calls" tone="text-indigo-600" />
                      <Link to={`/leads?propertyId=${p.id}`} className="hover:ring-primary/40 rounded-full ring-1 ring-transparent"><Stat Icon={Users2} n={p.stats?.leads ?? p.leadCount} label="leads" tone="text-amber-600" /></Link>
                    </div>
                  </div>
                  <Actions p={p} onDone={reload} onError={setActionError} />
                </li>
              ))}
            </ul>
            <Pager page={page} total={data.total} limit={data.limit} onChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}

// A live listing opens its page on the website; others have no public page yet.
function Open({ p, children, ...props }) {
  return p.state === 'live'
    ? <a href={publicUrl(p)} target="_blank" rel="noreferrer" title="Open on the website" {...props}>{children}</a>
    : <Link to={`/properties/${p.id}`} title="Open the listing" {...props}>{children}</Link>;
}

// One engagement count chip (views, saves, shares, WhatsApp, calls, leads).
function Stat({ Icon, n, label, tone }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2 py-0.5 text-xs text-body ring-1 ring-slate-200/70" title={label}>
      <Icon className={`h-3.5 w-3.5 ${tone}`} /> <strong className="font-semibold text-heading">{n ?? 0}</strong> {label}
    </span>
  );
}
