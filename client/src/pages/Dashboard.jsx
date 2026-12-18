import { Link } from 'react-router-dom';
import { Layers3, Activity, TriangleAlert, CircleCheck, ArrowUpRight, ArrowRight } from 'lucide-react';
import { useResource } from '../hooks/useWorkspace.js';
import { Heading, ResourceState, NewIncident, Empty } from '../components/common/UI.jsx';
import IncidentTable from '../components/incidents/IncidentTable.jsx';
import Charts from '../components/charts/LazyCharts.jsx';
import { useAuth } from '../hooks/useAuth.js';

const metrics = [
  ['total', 'Total Incidents', Layers3, 'text-indigo-700 bg-indigo-50', ''],
  ['active', 'Active Incidents', Activity, 'text-amber-700 bg-amber-50', '?status=Active'],
  ['critical', 'Critical Active Incidents', TriangleAlert, 'text-red-600 bg-red-50', '?status=Active&severity=P1'],
  ['resolved', 'Resolved Incidents', CircleCheck, 'text-emerald-600 bg-emerald-50', '?status=Resolved'],
];

export default function Dashboard() {
  const summary = useResource('/dashboard/summary');
  const recent = useResource('/incidents?limit=5');
  const { user } = useAuth();
  return <>
    <Heading title="Incident overview" subtitle="Track active incidents, severity and resolution across your team."><NewIncident /></Heading>
    {!summary.data ? <ResourceState resources={[summary]} /> : <>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
        {metrics.map(([key, title, Icon, color, query]) => <Link key={key} to={'/incidents' + query}
          className="panel group relative flex flex-col gap-3 p-4 transition-colors hover:border-indigo-300 sm:p-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className={'grid size-9 place-items-center rounded-[10px] ' + color}><Icon size={19} /></span>
            <span className="text-[13px] font-medium text-slate-600">{title}</span>
          </div>
          <div className="mt-auto flex items-end justify-between">
            <strong className="text-[30px] leading-none tracking-tight">{summary.data[key]}</strong>
            <ArrowUpRight size={17} className="text-slate-400 group-hover:text-indigo-600" />
          </div>
        </Link>)}
      </div>
      {!summary.data.total && <div className="panel p-5">
        <h2 className="panel-title mb-2">Report your first incident</h2>
        {user.role === 'admin' ? <>Start by <Link to="/services" className="text-link">adding a service</Link>, then choose New Incident.</> :
          <>Choose New Incident and select an affected service. If none exist, ask your administrator to create one.</>}
      </div>}
      <Charts data={summary.data} />
    </>}
    <section className="panel overflow-hidden">
      <div className="flex items-center justify-between p-5"><h2 className="panel-title">Recent incidents</h2>
        <Link to="/incidents" className="text-link">View all <ArrowRight size={15} /></Link>
      </div>
      {!recent.data ? <ResourceState resources={[recent]} /> : recent.data.length ?
        <IncidentTable rows={recent.data} recent /> : <Empty title="No incidents reported" />}
    </section>
  </>;
}
