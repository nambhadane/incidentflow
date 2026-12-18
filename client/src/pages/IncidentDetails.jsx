import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Pencil, Trash2, UserPlus } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useAction, useResource } from '../hooks/useWorkspace.js';
import { incidents } from '../services/workspace.js';
import { canEdit, dateTime, duration, stages } from '../utils/incident.js';
import { Feedback, ResourceState } from '../components/common/UI.jsx';
import { SeverityBadge, StatusBadge } from '../components/incidents/Badges.jsx';
import IncidentDialog from '../components/incidents/IncidentDialog.jsx';
import Timeline from '../components/incidents/Timeline.jsx';

const actions = ['Start investigation', 'Mark as identified', 'Move to monitoring', 'Resolve incident', 'Reopen incident'];

function Workflow({ item, user, refresh, open, action, pending }) {
  const stage = stages.indexOf(item.status);
  const allowed = user.role === 'admin' || (stage !== 4 && item.assignedTo?._id === user.id);
  function advance() {
    if (stage >= 3) return open(actions[stage]);
    action.run(() => incidents.advance(item, { status: stages[stage + 1] }), 'Status updated', refresh);
  }
  return <section className="panel space-y-5 p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="panel-title">Incident lifecycle</h2>
      {allowed && <button className="btn accent" onClick={advance} disabled={pending}>{actions[stage]} <ArrowRight size={15} /></button>}
    </div>
    <ol className="flex flex-col gap-2 md:flex-row md:items-center">
      {stages.map((name, index) => <li key={name} aria-current={index === stage ? 'step' : undefined}
        className={'flex items-center gap-2 text-xs font-semibold md:last:flex-none md:flex-1 ' + (index === stage ? 'text-indigo-700' : 'text-slate-600')}>
        <span className={'grid size-7 shrink-0 place-items-center rounded-full ' + (index < stage ? 'bg-emerald-50 text-emerald-700' : index === stage ? 'bg-indigo-600 text-white' : 'bg-slate-100')}>
          {index < stage ? <Check size={16} aria-label="Completed" /> : index + 1}
        </span>{name}
        {index < 4 && <span className={'hidden h-0.5 flex-1 md:block ' + (index < stage ? 'bg-emerald-300' : 'bg-slate-200')} />}
      </li>)}
    </ol>
  </section>;
}

function Details({ item }) {
  const fields = {
    'Affected service': item.service?.name, Environment: item.environment,
    'Reported by': item.reportedBy?.name, 'Assigned developer': item.assignedTo?.name || 'Unassigned',
    Created: dateTime(item.createdAt), Updated: dateTime(item.updatedAt),
  };
  return <dl className="space-y-4">{Object.entries(fields).map(([key, value]) =>
    <div key={key}><dt className="mb-1 text-xs text-slate-500">{key}</dt><dd className="font-medium wrap-anywhere">{value}</dd></div>)}</dl>;
}

export default function IncidentDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const admin = user.role === 'admin';
  const [mode, setMode] = useState('');
  const record = useResource('/incidents/' + id);
  const activity = useResource('/incidents/' + id + '/activity');
  const users = useResource('/users');
  const services = useResource('/services');
  // Comments change the same version as edits, assignments and transitions.
  const action = useAction();
  const pending = action.busy || record.refreshing || activity.refreshing;
  const resources = [record, activity, users, services];
  if (resources.some(r => !r.data)) return <>
    <Link className="text-link" to="/incidents"><ArrowLeft size={16} />Back to incidents</Link>
    <ResourceState resources={resources} />
  </>;
  const item = record.data;
  function refresh() {
    setMode('');
    record.reload();
    activity.reload();
  }

  return <>
    <Link className="text-link" to="/incidents"><ArrowLeft size={16} />Back to incidents</Link>
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0 flex-[1_1_420px]">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="font-mono font-semibold text-indigo-700">{item.incidentId}</span>
          <SeverityBadge value={item.severity} /><StatusBadge value={item.status} />
        </div>
        <h1 className="text-2xl font-bold tracking-tight wrap-anywhere sm:text-3xl">{item.title}</h1>
      </div>
      <div className="flex gap-2">
        {canEdit(item, user) && !pending && <Link className="btn" to={'/incidents/' + id + '/edit'}><Pencil size={15} />Edit</Link>}
        {admin && <button className="btn text-red-700" disabled={pending} onClick={() => setMode('Delete incident')}><Trash2 size={15} />Delete</button>}
      </div>
    </div>
    <Feedback error={action.error} />
    <Workflow item={item} user={user} refresh={refresh} open={setMode} action={action} pending={pending} />
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[minmax(0,1fr)_320px]">
      <aside className="panel space-y-5 p-6 lg:col-start-2 lg:row-start-1">
        <h2 className="panel-title">Details</h2>
        <Details item={item} />
        {admin && users.data.some(person => person._id !== item.assignedTo?._id) ?
          <button className="btn w-full" disabled={pending} onClick={() => setMode('Assign developer')}><UserPlus size={16} />{item.assignedTo ? 'Reassign' : 'Assign developer'}</button> :
          !item.assignedTo && <button className="btn w-full" disabled={pending}
            onClick={() => action.run(() => incidents.assign(item, user.id), 'Incident claimed', refresh)}>Claim incident</button>}
      </aside>
      <div className="min-w-0 space-y-5">
        <section className="panel space-y-3 p-6"><h2 className="panel-title">Description</h2>
          <p className="leading-6 whitespace-pre-wrap wrap-anywhere text-slate-700">{item.description}</p>
        </section>
        {item.resolvedAt && <section className="panel space-y-3 p-6 wrap-anywhere">
          <h2 className="panel-title text-emerald-700">Resolved in {duration(item.resolutionDurationMs)}</h2>
          <p>{item.resolvedBy?.name} · {dateTime(item.resolvedAt)}</p>
          {Object.entries({ 'Root cause': item.rootCause, 'Resolution notes': item.resolution, 'Preventive action': item.preventiveAction })
            .map(([label, value]) => value && <div key={label}><h3 className="font-semibold">{label}</h3><p className="whitespace-pre-wrap">{value}</p></div>)}
        </section>}
        <Timeline action={action} pending={pending} item={item} events={activity.data} users={users.data} services={services.data} refresh={refresh} />
      </div>
    </div>
    {mode && <IncidentDialog mode={mode} item={item} users={users.data} close={() => setMode('')} refresh={refresh} />}
  </>;
}
