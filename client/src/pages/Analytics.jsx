import { Link } from 'react-router-dom';
import { useResource } from '../hooks/useWorkspace.js';
import { Heading, ResourceState } from '../components/common/UI.jsx';
import { StatusBadge } from '../components/incidents/Badges.jsx';
import Charts from '../components/charts/LazyCharts.jsx';
import { duration } from '../utils/incident.js';

export default function Analytics() {
  const summary = useResource('/dashboard/summary');
  const { data } = summary;
  if (!data) return <ResourceState resources={[summary]} />;
  return <>
    <Heading title="Analytics" subtitle="All-time team totals and daily activity in UTC." />
    <div className="grid gap-4 sm:grid-cols-3">
      {Object.entries({ Resolved: data.resolved, Unresolved: data.active, 'Mean time to resolution': duration(data.mttrMs) })
        .map(([title, value]) => <div key={title} className="panel p-5">
          <p className="text-slate-600">{title}</p><p className="mt-2 text-2xl font-bold">{value}</p>
        </div>)}
    </div>
    <Charts data={data} />
    <section className="panel space-y-4 p-5">
      <h2 className="panel-title">Status distribution</h2>
      {Object.entries(data.status).map(([status, count]) => <Link to={'/incidents?status=' + status} key={status}
        className="grid grid-cols-[118px_1fr_auto] items-center gap-3">
        <div><StatusBadge value={status} /></div>
        <div className="h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-600" style={{ width: count / (data.total || 1) * 100 + '%' }} /></div>
        <strong>{count}</strong>
      </Link>)}
    </section>
    <p className="text-slate-600">Reopened incidents return to active counts. Only the latest resolution of each currently resolved incident contributes to the trend and mean time.</p>
  </>;
}
