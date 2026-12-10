import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Pencil, Trash2, Users2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { app } from '../../lib/api';
import { inr, fmtDate } from '../../lib/format';
import { Card, Badge, Loading, ErrorBox, useLoad, useAction, Modal, Select, Tabs, Empty, Stat } from '../../components/kit';
import { Alert, Field, TextInput, Spinner } from '../../components/ui';
import { ProjectForm, PROJECT_STATUS } from './projectForm';

const UNIT_STYLE = {
  available: 'bg-success/10 text-success ring-success/30',
  hold: 'bg-slate-100 text-slate-600 ring-slate-300',
  booked: 'bg-warning/15 text-[#8A5A12] ring-warning/40',
  sold: 'bg-primary-light text-primary-deep ring-primary/30',
};

function AddUnits({ open, onClose, projectId, onDone }) {
  const [f, setF] = useState({ tower: 'A', fromFloor: 1, toFloor: 10, unitsPerFloor: 4, bhk: 2, carpetArea: '', price: '' });
  const a = useAction();
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const count = Math.max(0, (Number(f.toFloor) - Number(f.fromFloor) + 1) * Number(f.unitsPerFloor || 0));
  const save = async () => {
    const r = await a.run(() =>
      app.post(`/projects/${projectId}/units/bulk`, {
        ...f,
        carpetArea: f.carpetArea === '' ? null : Number(f.carpetArea),
        price: f.price === '' ? null : Number(f.price),
      })
    );
    if (r) onDone(r.data);
  };
  return (
    <Modal open={open} onClose={onClose} title="Add units"
      footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={a.busy} onClick={save}>{a.busy && <Spinner />} Add {count} units</button></>}>
      <div className="space-y-4">
        {a.error && <Alert>{a.error}</Alert>}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Field id="ut" label="Tower"><TextInput id="ut" value={f.tower} onChange={set('tower')} maxLength={20} /></Field>
          <Field id="uf" label="From floor"><TextInput id="uf" type="number" min="0" value={f.fromFloor} onChange={set('fromFloor')} /></Field>
          <Field id="ut2" label="To floor"><TextInput id="ut2" type="number" min="0" value={f.toFloor} onChange={set('toFloor')} /></Field>
          <Field id="upf" label="Units / floor"><TextInput id="upf" type="number" min="1" max="40" value={f.unitsPerFloor} onChange={set('unitsPerFloor')} /></Field>
          <Field id="ub" label="BHK"><TextInput id="ub" type="number" min="0" value={f.bhk} onChange={set('bhk')} /></Field>
          <Field id="ua" label="Carpet (sq ft)"><TextInput id="ua" type="number" min="0" value={f.carpetArea} onChange={set('carpetArea')} /></Field>
          <Field id="up" label="Price (₹)"><TextInput id="up" type="number" min="0" value={f.price} onChange={set('price')} /></Field>
        </div>
        <p className="text-xs text-muted">
          Unit numbers are created as {f.tower ? `${f.tower}-` : ''}{f.fromFloor}01, {f.tower ? `${f.tower}-` : ''}{f.fromFloor}02 … Existing numbers are skipped.
        </p>
      </div>
    </Modal>
  );
}

function Book({ open, onClose, project, units, onDone }) {
  const leads = useLoad(() => (open ? app.get('/leads', { projectId: project.id, limit: 100 }) : Promise.resolve(null)), [open]);
  const [f, setF] = useState({ unitId: '', leadId: '', buyerName: '', buyerPhone: '', amount: '' });
  const a = useAction();
  const free = units.filter((u) => ['available', 'hold'].includes(u.status));
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const save = async () => {
    const r = await a.run(() => app.post(`/projects/${project.id}/bookings`, { ...f, leadId: f.leadId || null, amount: Number(f.amount) }));
    if (r) onDone();
  };
  return (
    <Modal open={open} onClose={onClose} title="New booking"
      footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={a.busy} onClick={save}>{a.busy && <Spinner />} Book unit</button></>}>
      <div className="space-y-4">
        {a.error && <Alert>{a.error}</Alert>}
        <Field id="bu" label="Unit" error={a.fields.unitId}>
          <Select
            id="bu"
            value={f.unitId}
            onChange={(v) => {
              const u = free.find((x) => x.id === v);
              setF((s) => ({ ...s, unitId: v, amount: s.amount || u?.price || '' }));
            }}
            options={[{ value: '', label: 'Choose a unit' }, ...free.map((u) => ({ value: u.id, label: `${u.unit_no} · ${u.bhk ?? '-'} BHK · ${inr(u.price)}` }))]}
          />
        </Field>
        <Field id="bl" label="From lead (optional)" hint="Choosing a channel partner's lead creates their commission.">
          <Select
            id="bl"
            value={f.leadId}
            onChange={(v) => {
              const l = leads.data?.data.find((x) => x.id === v);
              setF((s) => ({ ...s, leadId: v, buyerName: l?.name || s.buyerName, buyerPhone: l?.phone || s.buyerPhone }));
            }}
            options={[{ value: '', label: 'No lead' }, ...(leads.data?.data || []).map((l) => ({ value: l.id, label: `${l.name}${l.fromPartner ? ' (partner)' : ''}` }))]}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="bn" label="Buyer name" error={a.fields.buyerName}><TextInput id="bn" value={f.buyerName} onChange={set('buyerName')} /></Field>
          <Field id="bp" label="Buyer mobile" error={a.fields.buyerPhone}><TextInput id="bp" type="tel" value={f.buyerPhone} onChange={set('buyerPhone')} /></Field>
        </div>
        <Field id="ba" label="Deal value (₹)" error={a.fields.amount}><TextInput id="ba" type="number" min="0" value={f.amount} onChange={set('amount')} /></Field>
      </div>
    </Modal>
  );
}

export default function ProjectDetail() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { account } = useAuth();
  const [tab, setTab] = useState('inventory');
  const [modal, setModal] = useState(null);
  const [tower, setTower] = useState('');
  const a = useAction();
  const project = useLoad(() => app.get(`/projects/${projectId}`).then((r) => r.data), [projectId]);
  const units = useLoad(() => app.get(`/projects/${projectId}/units`).then((r) => r.data), [projectId]);
  const bookings = useLoad(() => app.get(`/projects/${projectId}/bookings`).then((r) => r.data), [projectId]);
  const towers = useMemo(() => [...new Set((units.data || []).map((u) => u.tower))], [units.data]);

  if (project.loading && !project.data) return <Loading />;
  if (project.error) return <ErrorBox error={project.error} />;
  const p = project.data;
  const org = account.organizations.find((o) => o.id === p.organizationId);
  const canEdit = ['owner', 'admin', 'manager'].includes(org?.role);
  const isAdmin = ['owner', 'admin'].includes(org?.role);
  const shown = (units.data || []).filter((u) => !tower || u.tower === tower);
  const floors = [...new Set(shown.map((u) => u.floor_no))].sort((x, y) => y - x);
  const refresh = () => {
    project.reload();
    units.reload();
    bookings.reload();
  };
  const unitAction = async (fn) => {
    await a.run(fn);
    setModal(null);
    refresh();
  };

  return (
    <div>
      <Link to="/projects" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary"><ArrowLeft className="h-4 w-4" /> Projects</Link>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight">{p.name}</h1>
            <Badge tone="purple">{PROJECT_STATUS[p.status]}</Badge>
          </div>
          <p className="mt-1 text-sm text-muted">
            {[p.locality, p.city].filter(Boolean).join(', ')}
            {p.reraNumber ? ` · RERA ${p.reraNumber}` : ''}
            {p.possessionDate ? ` · possession ${p.possessionDate}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/leads?projectId=${p.id}`} className="btn-outline"><Users2 className="h-4 w-4" /> Leads</Link>
          {canEdit && <button className="btn-outline" onClick={() => setModal('edit')}><Pencil className="h-4 w-4" /> Edit</button>}
          {isAdmin && <button className="btn-danger" onClick={() => setModal('delete')} aria-label="Delete project"><Trash2 className="h-4 w-4" /></button>}
        </div>
      </div>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Total units" value={p.units} />
        <Stat label="Available" value={p.available} tone="green" />
        <Stat label="Booked" value={p.booked} tone="amber" />
        <Stat label="Sold" value={p.sold} />
      </div>
      <Tabs tabs={[{ value: 'inventory', label: 'Inventory' }, { value: 'bookings', label: 'Bookings', count: bookings.data?.length }]} value={tab} onChange={setTab} />
      {a.error && <div className="mb-3"><Alert>{a.error}</Alert></div>}

      {tab === 'inventory' && (
        <Card
          title="Units"
          subtitle={canEdit ? 'Click a unit to change its status or price' : undefined}
          actions={
            <div className="flex gap-2">
              {towers.length > 1 && (
                <Select className="py-1.5 text-sm" value={tower} onChange={setTower} options={[{ value: '', label: 'All towers' }, ...towers.map((t) => ({ value: t, label: `Tower ${t || '-'}` }))]} aria-label="Tower" />
              )}
              {canEdit && <button className="btn-primary px-3 py-2" onClick={() => setModal('units')}><Plus className="h-4 w-4" /> Add units</button>}
            </div>
          }
        >
          {units.loading && !units.data ? (
            <Loading />
          ) : !shown.length ? (
            <Empty title="No units yet">Add towers and floors to build the inventory grid.</Empty>
          ) : (
            <>
              <div className="mb-3 flex flex-wrap gap-3 text-xs">
                {Object.keys(UNIT_STYLE).map((s) => (
                  <span key={s} className="inline-flex items-center gap-1.5 capitalize"><span className={`h-3 w-3 rounded ring-1 ${UNIT_STYLE[s]}`} />{s}</span>
                ))}
              </div>
              <div className="space-y-1.5 overflow-x-auto pb-1">
                {floors.map((fl) => (
                  <div key={fl} className="flex items-center gap-1.5">
                    <span className="w-14 shrink-0 text-right text-xs text-muted">Floor {fl}</span>
                    {shown.filter((u) => u.floor_no === fl).map((u) => (
                      <button
                        key={u.id}
                        disabled={!canEdit}
                        onClick={() => setModal({ unit: u })}
                        title={`${u.unit_no} · ${u.bhk ?? '-'} BHK · ${inr(u.price)} · ${u.status}`}
                        className={`min-w-[64px] rounded-lg px-2 py-1.5 text-xs font-semibold ring-1 transition hover:scale-105 disabled:hover:scale-100 ${UNIT_STYLE[u.status]}`}
                      >
                        {u.unit_no}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      )}

      {tab === 'bookings' && (
        <Card title="Bookings" actions={canEdit && <button className="btn-primary px-3 py-2" onClick={() => setModal('book')}><Plus className="h-4 w-4" /> New booking</button>} padded={false}>
          {!bookings.data?.length ? (
            <Empty title="No bookings yet" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {bookings.data.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-heading">{b.unit_no} · {b.buyer_name}</p>
                    <p className="text-xs text-muted">
                      {fmtDate(b.booked_at)} · {inr(b.amount)}
                      {b.partner_name ? ` · partner ${b.partner_name}${b.commission != null ? `, commission ${inr(b.commission)} (${b.commission_status})` : ''}` : ''}
                    </p>
                  </div>
                  <Badge tone={b.status === 'booked' ? 'green' : 'gray'}>{b.status}</Badge>
                  {isAdmin && b.status === 'booked' && (
                    <button className="text-sm text-danger" onClick={() => unitAction(() => app.post(`/bookings/${b.id}/cancel`))}>Cancel</button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {modal === 'edit' && <ProjectForm open project={p} onClose={() => setModal(null)} onSaved={() => { setModal(null); project.reload(); }} />}
      {modal === 'units' && <AddUnits open projectId={p.id} onClose={() => setModal(null)} onDone={() => { setModal(null); refresh(); }} />}
      {modal === 'book' && <Book open project={p} units={units.data || []} onClose={() => setModal(null)} onDone={() => { setModal(null); refresh(); }} />}
      <Modal open={Boolean(modal?.unit)} onClose={() => setModal(null)} title={`Unit ${modal?.unit?.unit_no || ''}`}>
        {modal?.unit && (
          <div className="space-y-4">
            <p className="text-sm text-body">
              {modal.unit.bhk ?? '-'} BHK · {modal.unit.carpet_area ?? '-'} sq ft · {inr(modal.unit.price)} · <span className="capitalize">{modal.unit.status}</span>
            </p>
            {modal.unit.status === 'booked' && <Alert tone="info">This unit has a booking. Cancel it from the Bookings tab, or mark it sold once registered.</Alert>}
            <div className="flex flex-wrap gap-2">
              {['available', 'hold', 'sold']
                .filter((s) => s !== modal.unit.status && !(modal.unit.status === 'booked' && s !== 'sold'))
                .map((s) => (
                  <button key={s} className="btn-outline capitalize" onClick={() => unitAction(() => app.patch(`/units/${modal.unit.id}`, { status: s }))}>Mark {s}</button>
                ))}
              {modal.unit.status === 'available' && (
                <button className="btn-danger" onClick={() => unitAction(() => app.del(`/units/${modal.unit.id}`))}>Remove unit</button>
              )}
            </div>
            <Field id="np" label="Price (₹)" hint="Saved when you leave the field.">
              <TextInput
                id="np"
                type="number"
                min="0"
                defaultValue={modal.unit.price ?? ''}
                onBlur={async (e) => {
                  const v = e.target.value === '' ? null : Number(e.target.value);
                  if (v !== modal.unit.price) {
                    await a.run(() => app.patch(`/units/${modal.unit.id}`, { price: v }));
                    units.reload();
                  }
                }}
              />
            </Field>
          </div>
        )}
      </Modal>
      <Modal open={modal === 'delete'} onClose={() => setModal(null)} title="Delete this project?"
        footer={<><button className="btn-outline" onClick={() => setModal(null)}>Cancel</button><button className="btn-danger" onClick={async () => { if (await a.run(() => app.del(`/projects/${p.id}`))) navigate('/projects'); else setModal(null); }}>Delete</button></>}>
        <p className="text-sm text-body">The project is removed from your list and your partners' list. Projects with active bookings cannot be deleted.</p>
      </Modal>
    </div>
  );
}
