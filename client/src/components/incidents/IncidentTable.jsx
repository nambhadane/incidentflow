import { Link } from 'react-router-dom';
import { ArrowUpRight, Pencil } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { canEdit, dateTime } from '../../utils/incident.js';
import { Avatar } from '../common/UI.jsx';
import { SeverityBadge, StatusBadge } from './Badges.jsx';

function Assignee({ user }) {
  return user ? <div className="flex min-w-0 items-center gap-2"><Avatar name={user.name} /><span className="truncate">{user.name}</span></div>
    : <span className="text-slate-500">Unassigned</span>;
}

export default function IncidentTable({ rows, recent = false }) {
  const { user } = useAuth();
  return <>
    <div className="hidden xl:block">
      <table className="w-full table-fixed text-left text-[13px] text-slate-600">
        <thead className="border-y border-slate-200 bg-slate-50 text-xs text-slate-600">
          <tr className="[&>th]:px-3 [&>th]:py-3 [&>th]:font-semibold">
            <th className="w-[108px] pl-5!">ID</th><th>Incident title</th><th className="w-[14%]">Service</th>
            <th className="w-28">Severity</th><th className="w-32">Status</th><th className="w-[15%]">Assignee</th>
            <th className="w-27">Created</th>{!recent && <th className="w-26">Actions</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map(item => {
            const url = '/incidents/' + item._id;
            return <tr key={item._id} className="hover:bg-slate-50 [&>td]:px-3 [&>td]:py-3">
              <td className="pl-5!"><Link className="font-mono text-xs font-semibold text-indigo-700 hover:underline" to={url}>{item.incidentId}</Link></td>
              <td><Link className="line-clamp-2 font-semibold wrap-anywhere text-slate-900 hover:text-indigo-700" to={url}>{item.title}</Link></td>
              <td className="truncate" title={item.service?.name}>{item.service?.name}</td>
              <td><SeverityBadge value={item.severity} /></td><td><StatusBadge value={item.status} /></td>
              <td><Assignee user={item.assignedTo} /></td>
              <td className="text-xs"><time dateTime={item.createdAt}>{dateTime(item.createdAt)}</time></td>
              {!recent && <td><Link className="icon-btn" aria-label={'View ' + item.incidentId} to={url}><ArrowUpRight size={16} /></Link>
                {canEdit(item, user) && <Link className="icon-btn" aria-label={'Edit ' + item.incidentId} to={url + '/edit'}><Pencil size={15} /></Link>}</td>}
            </tr>;
          })}
        </tbody>
      </table>
    </div>
    <div className="divide-y divide-slate-200 xl:hidden">
      {rows.map(item => <Link key={item._id} to={'/incidents/' + item._id} className="block space-y-2 p-4 hover:bg-slate-50">
        <div className="flex flex-wrap items-center gap-2"><span className="mr-auto font-mono text-xs font-semibold text-indigo-700">{item.incidentId}</span>
          <SeverityBadge value={item.severity} /><StatusBadge value={item.status} /></div>
        <p className="font-semibold wrap-anywhere">{item.title}</p>
        <p className="text-xs wrap-anywhere text-slate-600">{item.service?.name} · {dateTime(item.createdAt)}</p>
        <div className="flex items-center justify-between gap-2 text-xs"><Assignee user={item.assignedTo} /><ArrowUpRight size={16} /></div>
      </Link>)}
    </div>
  </>;
}
