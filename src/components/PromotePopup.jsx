import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building, Check, CheckCircle2 } from 'lucide-react';
import { app, fileUrl, SITE_URL } from '../lib/api';
import { inr } from '../lib/format';
import { AUDIENCE_PAGE, gstNote, perDay, rupees } from '../lib/billing';
import { Modal } from './kit';

const ASK = {
  owner: ['urgency', 'How soon do you want to close?', [['normal', 'No hurry'], ['more', 'More views'], ['urgent', 'Soon']]],
  agent: ['need', 'How many leads do you need?', [['low', 'Up to 25'], ['medium', 'Around 40'], ['high', 'Around 90'], ['elite', '180+']]],
};

// Shown after a listing is sent for review, and again from the notification or
// WhatsApp link when it is live (live = true). The listing is already saved,
// so closing this loses nothing. The server picks the package.
export default function PromotePopup({ first, live = false, onDone }) {
  const [r, setR] = useState(first);
  const [answer, setAnswer] = useState('');
  const navigate = useNavigate();
  const p = r.property;
  const plan = r.plan;
  const ask = ASK[r.audience];
  const result = (x) => app.post(`/properties/${p.id}/recommend/result`, { result: x }).catch(() => {});
  const close = () => { result('dismissed'); onDone(); };
  const choose = async () => {
    await result('chosen');
    if (plan.price == null) window.location.href = `${SITE_URL}/packages/${AUDIENCE_PAGE[plan.audience]}#talk`;
    else navigate(`/checkout?plan=${plan.code}&property=${p.id}`);
  };
  const compare = async () => { await result('compared'); navigate('/packages'); };
  const change = async (v) => {
    setAnswer(v);
    const x = await app.post(`/properties/${p.id}/recommend`, { [ask[0]]: v, again: live }).catch(() => null);
    if (x?.data) setR(x.data);
  };
  return (
    <Modal open wide onClose={close} title={live ? 'Your listing is live' : 'Listing submitted'}>
      <p className="flex items-center gap-2 rounded-xl bg-success/10 px-4 py-3 text-sm font-semibold text-success"><CheckCircle2 className="h-5 w-5 shrink-0" /> {live ? 'Buyers can see it now. It stays free.' : 'Saved and sent for review. You will hear from us when it is live.'}</p>
      <h3 className="mt-5 text-2xl font-extrabold tracking-tight text-heading">Want to Sell Your Property Faster?</h3>
      <p className="mt-1 text-sm text-body">Give your property more promotional visibility with the right HomiqueGuide plan.</p>
      <div className="mt-4 flex items-center gap-4 rounded-2xl bg-slate-50 p-3">
        <span className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-200">{p.coverUrl ? <img src={fileUrl(p.coverUrl)} alt="" className="h-full w-full object-cover" /> : <Building className="h-6 w-6 text-slate-400" />}</span>
        <span className="min-w-0 text-sm"><b className="block truncate text-heading">{p.title}</b><span className="text-muted">{[p.city, p.price ? inr(p.price) : ''].filter(Boolean).join(' · ')}</span></span>
      </div>
      {ask && <fieldset className="mt-4"><legend className="text-sm font-semibold text-heading">{ask[1]}</legend><div className="mt-2 flex flex-wrap gap-2">{ask[2].map(([v, l]) => <button key={v} type="button" aria-pressed={answer === v} onClick={() => change(v)} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${answer === v ? 'bg-primary text-white' : 'bg-slate-100 text-body hover:text-primary'}`}>{l}</button>)}</div></fieldset>}
      <section aria-live="polite" className="mt-4 rounded-2xl border-2 border-primary p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-sm font-semibold text-primary">{r.reason || 'Suggested for this listing'}</p><p className="text-xl font-extrabold text-heading">{plan.name}</p></div>
          <p className="text-right"><b className="block text-2xl text-heading">{plan.price == null ? 'On request' : rupees(plan.price)}</b><span className="text-xs text-muted">{plan.price == null ? 'Written quote' : `${plan.durationDays} days · ${gstNote(plan)}${perDay(plan)}`}</span></p>
        </div>
        <ul className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">{plan.leads && <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />{plan.leads} leads</li>}{plan.features.slice(0, 6).map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />{f}</li>)}</ul>
      </section>
      <div className="mt-5 grid gap-2 sm:grid-cols-2"><button className="btn-primary" onClick={choose}>Choose This Plan</button><button className="btn-outline" onClick={compare}>Compare Packages</button></div>
      <button className="mx-auto mt-4 block text-sm font-semibold text-body underline hover:text-primary" onClick={close}>Continue with Free Listing</button>
    </Modal>
  );
}
