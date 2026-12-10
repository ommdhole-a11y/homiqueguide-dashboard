import { useState } from 'react';
import { Eye, Users2, Trophy, Building } from 'lucide-react';
import { Link } from 'react-router-dom';
import { app } from '../lib/api';
import { PageHeader, Card, Stat, Loading, ErrorBox, useLoad, Tabs, BarChart, HBars, Empty } from '../components/kit';
import { sourceLabel } from './leads/LeadsList';

export default function Analytics() {
  const [days, setDays] = useState(30);
  const { data, error, loading, reload } = useLoad(() => app.get('/analytics/overview', { days }).then((r) => r.data), [days]);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const d = data;
  return (
    <div>
      <PageHeader title="Analytics" subtitle="Real numbers from your listings and leads." />
      <Tabs tabs={[{ value: 7, label: '7 days' }, { value: 30, label: '30 days' }, { value: 90, label: '90 days' }]} value={days} onChange={setDays} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Live listings" value={d.listings.live || 0} hint={`${d.listings.total || 0} total`} Icon={Building} />
        <Stat label="Listing views" value={d.series.reduce((s, x) => s + x.views, 0)} hint={`Last ${days} days`} Icon={Eye} tone="blue" />
        <Stat label="Leads" value={d.series.reduce((s, x) => s + x.leads, 0)} hint={`Last ${days} days`} Icon={Users2} tone="amber" />
        <Stat label="Conversion" value={`${d.leads.conversion}%`} hint={`${d.leads.won || 0} won of ${d.leads.total || 0}`} Icon={Trophy} tone="green" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Leads per day"><BarChart data={d.series.map((x) => ({ day: x.day.slice(5), leads: x.leads }))} labelKey="day" valueKey="leads" /></Card>
        <Card title="Views per day" subtitle="One view per visitor per day"><BarChart data={d.series.map((x) => ({ day: x.day.slice(5), views: x.views }))} labelKey="day" valueKey="views" color="#1E3BEB" /></Card>
        <Card title="Pipeline"><HBars rows={d.leads.byStage} /></Card>
        <Card title="Lead sources">{d.leads.bySource.length ? <HBars rows={d.leads.bySource.map((s) => ({ label: sourceLabel(s.source), n: s.n }))} /> : <p className="text-sm text-muted">No leads yet.</p>}</Card>
        <Card title="Top listings" className="lg:col-span-2" padded={false}>
          {d.topListings.length ? (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-muted"><tr><th className="px-5 py-2.5">Listing</th><th className="px-3 py-2.5 text-right">Views</th><th className="px-5 py-2.5 text-right">Leads</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {d.topListings.map((t) => (
                  <tr key={t.id}><td className="px-5 py-2.5"><Link className="font-medium text-heading hover:text-primary" to={`/properties/${t.id}`}>{t.title}</Link></td><td className="px-3 py-2.5 text-right">{t.views}</td><td className="px-5 py-2.5 text-right font-semibold">{t.leads}</td></tr>
                ))}
              </tbody>
            </table>
          ) : <Empty Icon={Building} title="No listings yet" />}
        </Card>
      </div>
    </div>
  );
}
