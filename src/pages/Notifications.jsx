import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, CheckCheck, MessageCircle, Settings2 } from 'lucide-react';
import { app } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { timeAgo } from '../lib/format';
import { PageHeader, Empty, Loading, useLoad, ErrorBox, Modal, useAction } from '../components/kit';
import { Alert, Checkbox, Spinner } from '../components/ui';

function Preferences({ open, onClose }) {
  const { data, loading } = useLoad(() => (open ? app.get('/notifications/preferences').then((r) => r.data) : Promise.resolve(null)), [open]);
  const [prefs, setPrefs] = useState({});
  const a = useAction();
  const value = (k) => (k.kind in prefs ? prefs[k.kind] : k.email);
  return (
    <Modal open={open} onClose={onClose} title="Email notifications"
      footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={a.busy} onClick={async () => { if (await a.run(() => app.put('/notifications/preferences', { preferences: prefs }))) onClose(); }}>{a.busy && <Spinner />} Save</button></>}>
      {loading || !data ? <Loading /> : (
        <div className="space-y-3">
          {a.error && <Alert>{a.error}</Alert>}
          {!data.emailAvailable && <Alert tone="info">Email sending is being set up. Your choices are saved and apply once it is live. In-app notifications always work.</Alert>}
          {data.kinds.map((k) => (
            <Checkbox key={k.kind} id={`p-${k.kind}`} checked={value(k)} onChange={(v) => setPrefs((p) => ({ ...p, [k.kind]: v }))}>{k.label}</Checkbox>
          ))}
        </div>
      )}
    </Modal>
  );
}

function WhatsAppSwitch() {
  const { account, setAccount } = useAuth();
  const a = useAction();
  const on = Boolean(account.whatsappUpdates);
  const change = () => a.run(() => app.put('/whatsapp-updates', { on: !on }).then((r) => setAccount(r.data)));
  return (
    <div className="card mb-4 flex flex-wrap items-center gap-4 p-4 sm:p-5">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${on ? 'bg-emerald-500 text-white' : 'bg-emerald-50 text-emerald-600'}`}><MessageCircle className="h-5 w-5" /></span>
      <div className="min-w-[200px] flex-1">
        <p className="font-semibold text-heading">WhatsApp updates are {on ? 'on' : 'off'}</p>
        <p className="text-[13px] text-muted">{on ? 'HomiqueGuide sends help with your listing, homes near the ones you viewed, and 2 to 3 tips or offers a week.' : 'Turn on to let HomiqueGuide send listing help, homes near the ones you viewed, and 2 to 3 tips or offers a week.'}</p>
        {a.error && <p className="mt-1 text-[13px] text-danger">{a.error}</p>}
      </div>
      <button className={on ? 'btn-outline' : 'btn-primary'} disabled={a.busy} onClick={change}>{a.busy && <Spinner />} {on ? 'Turn off' : 'Turn on'}</button>
    </div>
  );
}

export default function Notifications() {
  const { data, error, loading, reload } = useLoad(() => app.get('/notifications'), []);
  const [prefs, setPrefs] = useState(false);
  const markAll = async () => {
    await app.post('/notifications/read', {});
    reload();
  };
  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle={data ? `${data.unread} unread` : ' '}
        actions={<>
          <button className="btn-outline" onClick={() => setPrefs(true)}><Settings2 className="h-4 w-4" /> Preferences</button>
          {data?.unread > 0 && <button className="btn-outline" onClick={markAll}><CheckCheck className="h-4 w-4" /> Mark all read</button>}
        </>}
      />
      <WhatsAppSwitch />
      {loading && !data ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : !data.data.length ? (
        <div className="card"><Empty Icon={BellRing} title="You're all caught up">New enquiries, review results and reminders appear here.</Empty></div>
      ) : (
        <ul className="card divide-y divide-slate-100">
          {data.data.map((n) => {
            const body = (
              <div className="flex gap-3">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-transparent' : 'bg-primary'}`} />
                <div className="min-w-0 flex-1">
                  <p className={`text-sm ${n.read ? 'text-body' : 'font-semibold text-heading'}`}>{n.title}</p>
                  {n.body && <p className="mt-0.5 text-[13px] text-muted">{n.body}</p>}
                  <p className="mt-0.5 text-xs text-muted">{timeAgo(n.created_at)}</p>
                </div>
              </div>
            );
            const mark = () => !n.read && app.post('/notifications/read', { ids: [n.id] }).catch(() => {});
            return (
              <li key={n.id} className="px-4 py-3.5 hover:bg-primary-light/30 sm:px-5">
                {n.link ? <Link to={n.link} onClick={mark} className="block">{body}</Link> : <button className="block w-full text-left" onClick={() => { mark(); reload(); }}>{body}</button>}
              </li>
            );
          })}
        </ul>
      )}
      <Preferences open={prefs} onClose={() => setPrefs(false)} />
    </div>
  );
}
