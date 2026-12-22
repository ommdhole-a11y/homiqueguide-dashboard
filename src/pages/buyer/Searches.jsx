import { BellRing, Trash2 } from 'lucide-react';
import { app, SITE_URL } from '../../lib/api';
import { PageHeader, Empty, Loading, useLoad, ErrorBox, useAction } from '../../components/kit';
import { Alert } from '../../components/ui';

export default function Searches() {
  const { data, error, loading, reload } = useLoad(() => app.get('/searches').then((r) => r.data), []);
  const a = useAction();
  const act = async (fn) => { if (await a.run(fn)) reload(); };
  const link = (f) => `${SITE_URL}/search?${new URLSearchParams(Object.entries(f).filter(([, v]) => v !== '' && v != null && !Array.isArray(v)).map(([k, v]) => [k, String(v)]))}`;
  return (
    <div>
      <PageHeader title="Saved searches" subtitle="We tell you when a new listing matches." />
      {a.error && <div className="mb-4"><Alert>{a.error}</Alert></div>}
      {loading && !data ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : !data.length ? (
        <div className="card"><Empty Icon={BellRing} title="No saved searches" action={<a className="btn-primary" href={`${SITE_URL}/search`}>Search now</a>}>Search on the website and choose “Alert me”.</Empty></div>
      ) : (
        <ul className="card divide-y divide-slate-100">
          {data.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
              <a href={link(s.filters)} className="min-w-0 flex-1 truncate font-semibold text-heading hover:text-primary">{s.label}</a>
              <label className="flex items-center gap-2 text-sm text-body"><input type="checkbox" className="h-4 w-4 accent-[#6633EC]" checked={s.email} disabled={a.busy} onChange={(e) => { const email = e.target.checked; act(() => app.patch(`/searches/${s.id}`, { email })); }} /> Alert me</label>
              <button className="rounded-lg p-2 text-danger hover:bg-danger/5" aria-label={`Delete ${s.label}`} disabled={a.busy} onClick={() => act(() => app.del(`/searches/${s.id}`))}><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
