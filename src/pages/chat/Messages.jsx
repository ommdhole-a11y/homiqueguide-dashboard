import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MessagesSquare, Send, ShieldAlert, BadgeCheck } from 'lucide-react';
import { app, SITE_URL } from '../../lib/api';
import { timeAgo } from '../../lib/format';
import { PageHeader, Empty, Loading, useLoad, ErrorBox, useAction } from '../../components/kit';
import { Alert, Spinner } from '../../components/ui';
import { PropertyThumb } from '../leads/LeadsList';

const POLL_MS = 8000;

function Thread({ id, onSeen }) {
  const { data, error, reload, setData } = useLoad(() => app.get(`/chats/${id}`).then((r) => r.data), [id]);
  const [body, setBody] = useState('');
  const a = useAction();
  const end = useRef(null);
  const count = data?.messages.length || 0;
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); if (count) onSeen(); }, [count, onSeen]);
  useEffect(() => {
    const t = setInterval(() => {
      if (!document.hidden) app.get(`/chats/${id}`).then((r) => setData(r.data)).catch(() => {});
    }, POLL_MS);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const send = async (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    const r = await a.run(() => app.post(`/chats/${id}/messages`, { body }));
    if (r) { setBody(''); setData({ ...data, messages: [...data.messages, r.data] }); }
  };
  if (error) return <div className="p-5"><ErrorBox error={error} onRetry={reload} /></div>;
  if (!data) return <Loading />;
  return (
    <div className="flex h-[70vh] min-h-[420px] flex-col">
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
        <Link to="/messages" className="rounded-lg p-1.5 text-muted hover:bg-slate-100 lg:hidden" aria-label="Back to messages"><ArrowLeft className="h-5 w-5" /></Link>
        <PropertyThumb url={data.property.cover_url} className="h-10 w-14" />
        <div className="min-w-0">
          <p className="flex items-center gap-1 font-semibold text-heading">{data.with}{data.phoneVerified && <BadgeCheck className="h-4 w-4 text-success" aria-label="Phone verified" />}</p>
          <a href={`${SITE_URL}/properties/${data.property.slug}`} target="_blank" rel="noreferrer" className="block truncate text-xs text-muted hover:text-primary">{data.property.title}</a>
        </div>
      </div>
      <p className="flex items-start gap-2 bg-warning/10 px-4 py-2 text-xs text-[#8A5A12]"><ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {data.warning}</p>
      <ul className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {data.messages.map((m) => (
          <li key={m.id} className={`flex flex-col ${m.mine ? 'items-end' : 'items-start'}`}>
            <p className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm ${m.mine ? 'bg-primary text-white' : 'bg-slate-100 text-heading'}`}>{m.body}</p>
            {m.warning && <p className="mt-1 max-w-[85%] rounded-xl bg-danger/10 px-3 py-1.5 text-xs font-semibold text-danger">{m.warning}</p>}
            <span className="mt-0.5 text-[11px] text-muted">{timeAgo(m.createdAt)}</span>
          </li>
        ))}
        <li ref={end} />
      </ul>
      {a.error && <div className="px-4 pb-2"><Alert>{a.error}</Alert></div>}
      <form onSubmit={send} className="flex gap-2 border-t border-slate-100 p-3">
        <input className="input" value={body} maxLength={1000} onChange={(e) => setBody(e.target.value)} placeholder="Write a message" aria-label="Message" />
        <button className="btn-primary" disabled={a.busy || !body.trim()} aria-label="Send">{a.busy ? <Spinner /> : <Send className="h-4 w-4" />}</button>
      </form>
    </div>
  );
}

export default function Messages() {
  const { id } = useParams();
  const { data, error, loading, reload } = useLoad(() => app.get('/chats').then((r) => r.data), []);
  return (
    <div>
      <PageHeader title="Messages" subtitle="Chats about listings. Your phone number is not shown here." />
      {loading && !data ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : !data.length && !id ? (
        <div className="card"><Empty Icon={MessagesSquare} title="No messages yet">Chats start from the “Chat with owner” button on a listing.</Empty></div>
      ) : (
        <div className="card grid overflow-hidden lg:grid-cols-[320px_1fr]">
          <ul className={`divide-y divide-slate-100 overflow-y-auto border-slate-100 lg:max-h-[70vh] lg:border-r ${id ? 'hidden lg:block' : ''}`}>
            {data.map((t) => (
              <li key={t.id}>
                <Link to={`/messages/${t.id}`} className={`flex gap-3 px-4 py-3 hover:bg-primary-light/40 ${t.id === id ? 'bg-primary-light/60' : ''}`}>
                  <PropertyThumb url={t.coverUrl} />
                  <div className="min-w-0 flex-1">
                    <p className="flex justify-between gap-2 text-sm font-semibold text-heading"><span className="truncate">{t.with}</span>{t.unread > 0 && <span className="rounded-full bg-danger px-1.5 text-[11px] text-white">{t.unread}</span>}</p>
                    <p className="truncate text-xs text-muted">{t.title}</p>
                    <p className="truncate text-xs text-body">{t.last}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <div className={id ? '' : 'hidden lg:block'}>{id ? <Thread key={id} id={id} onSeen={reload} /> : <Empty Icon={MessagesSquare} title="Choose a chat" />}</div>
        </div>
      )}
    </div>
  );
}
