// WhatsApp number check and "delete my data", shown on Login & security.
import { useEffect, useState } from 'react';
import { MessageCircle, Trash2 } from 'lucide-react';
import { app } from '../lib/api';
import { useLoad, useAction, Modal } from '../components/kit';
import { Alert, Spinner, TextInput } from '../components/ui';

export function WhatsAppCheck() {
  const { data, reload, setData } = useLoad(() => app.get('/phone-check').then((r) => r.data), []);
  const [code, setCode] = useState(null);
  const a = useAction();
  useEffect(() => {
    if (!code || data?.verified) return undefined;
    const t = setInterval(() => app.get('/phone-check').then((r) => setData(r.data)).catch(() => {}), 4000);
    const stop = setTimeout(() => setCode(null), code.expiresInMinutes * 60_000);
    return () => { clearInterval(t); clearTimeout(stop); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, data?.verified]);
  if (!data || (!data.available && !data.verified)) return null;
  return (
    <section className="card p-6">
      <h2 className="flex items-center gap-2 font-bold"><MessageCircle className="h-5 w-5 text-success" /> Verify your number on WhatsApp</h2>
      {data.verified ? <p className="mt-2 text-sm text-success">Your number is verified.</p> : (
        <div className="mt-3 space-y-3 text-sm">
          {a.error && <Alert>{a.error}</Alert>}
          <p className="text-body">Send us one ready message from {data.phone}. It is free, and a verified number raises the trust score of your listings.</p>
          {code ? <><a href={code.link} target="_blank" rel="noreferrer" className="btn-primary">Open WhatsApp and send VERIFY-{code.code}</a><p className="text-muted"><Spinner /> Waiting for your message. The code works for {code.expiresInMinutes} minutes.</p></>
            : <button className="btn-primary" disabled={a.busy} onClick={async () => { const r = await a.run(() => app.post('/phone-check')); if (r) setCode(r.data); else reload(); }}>Verify on WhatsApp</button>}
        </div>
      )}
    </section>
  );
}

export function DeleteData() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const a = useAction();
  const go = async () => { if (await a.run(() => app.post('/delete-my-data', { confirm: text }))) window.location.assign('/login'); };
  return (
    <section className="card p-6">
      <h2 className="font-bold">Delete my data</h2>
      <p className="mt-1 text-sm text-muted">Removes your profile, chats, saved items, verification papers and listings, and your details from enquiries you sent. This cannot be undone.</p>
      <button className="btn-danger mt-4" onClick={() => setOpen(true)}><Trash2 className="h-4 w-4" /> Delete my data</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Delete all my data?" footer={<><button className="btn-outline" onClick={() => setOpen(false)}>Keep my account</button><button className="btn-danger" disabled={text !== 'DELETE' || a.busy} onClick={go}>{a.busy && <Spinner />} Delete for ever</button></>}>
        <div className="space-y-3 text-sm">
          {a.error && <Alert>{a.error}</Alert>}
          <p>Your listings leave the website at once and you are signed out everywhere. Type <strong>DELETE</strong> to confirm.</p>
          <TextInput value={text} onChange={(e) => setText(e.target.value)} aria-label="Type DELETE" autoComplete="off" />
        </div>
      </Modal>
    </section>
  );
}
