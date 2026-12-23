import { useState } from 'react';
import { BadgeCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, app } from '../lib/api';
import { PhotoPicker } from '../components/Avatar';
import { mainRole, roleLabel } from '../lib/roles';
import { Alert, Field, Spinner, TextInput } from '../components/ui';
import RolesCard from './RolesCard';
import { STATES } from '../listing-form/options';
import { phoneProblem } from './AddPhone';

function Verified({ ok }) {
  return ok ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success"><BadgeCheck className="h-3.5 w-3.5" /> Verified</span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-xs font-semibold text-[#8A5A12]"><AlertCircle className="h-3.5 w-3.5" /> Not verified</span>
  );
}

export default function Profile() {
  const { account, setAccount, refresh } = useAuth();
  const company = account.organizations.find((o) => ['owner', 'admin'].includes(o.role));
  // The server keeps every other profile field: send them back unchanged.
  const savePhoto = async (avatarUrl) => { setAccount(await api.updateMe({ profile: { ...account.profile, avatarUrl } })); setForm((f) => ({ ...f, avatarUrl })); };
  const saveLogo = async (logoUrl) => { await app.patch(`/organizations/${company.id}`, { logoUrl }); await refresh(); };
  const [form, setForm] = useState({ name: account.name, phone: account.phone || '', ...account.profile });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ tone: '', text: '' });
  const [fields, setFields] = useState({});
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({});
    setFields({});
    try {
      const { name, phone, ...profile } = form;
      if (phone.trim() !== (account.phone || '')) {
        const problem = phoneProblem(phone);
        if (problem) {
          setFields({ phone: problem });
          setMsg({ tone: 'error', text: problem });
          return;
        }
        await api.setPhone(phone);
      }
      setAccount(await api.updateMe({ name, profile }));
      setMsg({ tone: 'success', text: 'Profile saved.' });
    } catch (err) {
      setMsg({ tone: 'error', text: err.message });
      setFields(err.fields || {});
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="animate-fadeUp">
      <h1 className="text-2xl font-extrabold tracking-tight">My profile</h1>
      <p className="mt-1 text-sm text-muted">Your photo, name and company appear on your listings.</p>

      <section className={`card mt-6 grid gap-6 p-6 ${company ? 'md:grid-cols-2' : ''}`}>
        <PhotoPicker name={account.name} url={account.profile.avatarUrl} label={['agent', 'broker'].includes(mainRole(account)) ? 'Your photo or logo' : 'Profile photo'} hint="JPG, PNG or WebP. A clear face or logo brings more calls." onSave={savePhoto} />
        {company && <PhotoPicker square name={company.name} url={company.logoUrl} label={`${company.name} logo`} hint="Shown on every listing posted by your company." onSave={saveLogo} />}
      </section>

      <form onSubmit={save} className="mt-6 space-y-6" noValidate>
        <section className="card p-6">
          <h2 className="font-bold">Personal details</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Full name" id="name" error={fields.name}>
              <TextInput id="name" value={form.name} onChange={set('name')} error={fields.name} autoComplete="name" />
            </Field>
            <Field label="Account type" id="type">
              <TextInput id="type" value={account.roles.map(roleLabel).join(', ')} disabled className="bg-slate-50 text-muted" />
            </Field>
            <Field label="Email" id="email" right={<Verified ok={account.emailVerified} />} hint="Contact support to change your email.">
              <TextInput id="email" value={account.email} disabled className="bg-slate-50 text-muted" />
            </Field>
            <Field label="Mobile number" id="phone" right={<Verified ok={account.phoneVerified} />} error={fields.phone} hint="Buyers and listers reach you on this number. Never shown publicly.">
              <TextInput id="phone" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} error={fields.phone} placeholder="98765 43210" maxLength={16} />
            </Field>
            <Field label="City" id="city">
              <TextInput id="city" value={form.city} onChange={set('city')} placeholder="e.g. Pune" autoComplete="address-level2" />
            </Field>
            <Field label="State" id="state">
              <select id="state" className="input" value={form.state || ''} onChange={set('state')}><option value="">Choose…</option>{STATES.map((x) => <option key={x}>{x}</option>)}</select>
            </Field>
            <Field label="Address" id="address" hint="Never shown publicly.">
              <TextInput id="address" value={form.address} onChange={set('address')} autoComplete="street-address" />
            </Field>
          </div>
        </section>

        {(account.isCompany || ['agent', 'broker', 'channel_partner'].some((r) => account.roles.includes(r))) && (
          <section className="card p-6">
            <h2 className="font-bold">{account.isCompany ? 'Company details' : 'Business details'}</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label={account.isCompany ? 'Company name' : 'Firm name (optional)'} id="companyName">
                <TextInput id="companyName" value={form.companyName} onChange={set('companyName')} autoComplete="organization" />
              </Field>
              <Field label="RERA number" id="reraNumber">
                <TextInput id="reraNumber" value={form.reraNumber} onChange={set('reraNumber')} />
              </Field>
              <Field label="GST number" id="gstNumber">
                <TextInput id="gstNumber" value={form.gstNumber} onChange={set('gstNumber')} className="uppercase" />
              </Field>
              <Field label="Website" id="companyWebsite" error={fields.companyWebsite}>
                <TextInput id="companyWebsite" type="url" value={form.companyWebsite} onChange={set('companyWebsite')} error={fields.companyWebsite} placeholder="https://" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="About" id="about" hint="A short description buyers will see.">
                  <textarea id="about" rows={4} className="input" value={form.about} onChange={set('about')} maxLength={1000} />
                </Field>
              </div>
            </div>
          </section>
        )}

        <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
          {msg.text && <div className="sm:mr-auto"><Alert tone={msg.tone}>{msg.text}</Alert></div>}
          <button type="submit" className="btn-primary" disabled={busy}>{busy && <Spinner />} Save changes</button>
        </div>
      </form>

      <div className="mt-6"><RolesCard /></div>
    </div>
  );
}
