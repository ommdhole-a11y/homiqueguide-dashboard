import { Heart, Trash2, Building } from 'lucide-react';
import { app, fileUrl, SITE_URL } from '../../lib/api';
import { inr, timeAgo } from '../../lib/format';
import { publicUrl } from '../../lib/listing';
import { PageHeader, Badge, Empty, Loading, useLoad, ErrorBox } from '../../components/kit';

export default function Saved() {
  const { data, error, loading, reload, setData } = useLoad(() => app.get('/saved').then((r) => r.data), []);
  const remove = async (id) => {
    setData(data.filter((p) => p.id !== id));
    await app.del(`/saved/${id}`).catch(reload);
  };
  return (
    <div>
      <PageHeader title="Saved properties" subtitle="Tap the heart on any property page to save it here." actions={<a href={`${SITE_URL}/properties`} className="btn-primary">Browse properties</a>} />
      {loading && !data ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : !data.length ? (
        <div className="card"><Empty Icon={Heart} title="No saved properties yet">Save homes you like to compare them later.</Empty></div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((p) => (
            <li key={p.id} className="card overflow-hidden">
              <a href={p.available ? publicUrl(p) : undefined} className="block aspect-[4/3] bg-slate-100">
                {p.coverUrl ? <img src={fileUrl(p.coverUrl.replace('.webp', '-640.webp'))} alt="" className="h-full w-full object-cover" loading="lazy" /> : <Building className="m-auto mt-16 h-8 w-8 text-slate-300" />}
              </a>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <a href={p.available ? publicUrl(p) : undefined} className="font-semibold text-heading hover:text-primary">{p.title}</a>
                  <button onClick={() => remove(p.id)} className="rounded-lg p-1.5 text-muted hover:bg-danger/5 hover:text-danger" aria-label={`Remove ${p.title}`}><Trash2 className="h-4 w-4" /></button>
                </div>
                <p className="text-[13px] text-muted">{[p.locality, p.city].filter(Boolean).join(', ')}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-bold text-primary">{inr(p.price)}{p.purpose === 'rent' ? '/mo' : ''}</span>
                  {p.available ? <span className="text-xs text-muted">Saved {timeAgo(p.savedAt)}</span> : <Badge>No longer available</Badge>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
