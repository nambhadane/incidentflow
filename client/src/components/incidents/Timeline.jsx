import { useState } from 'react';
import { CirclePlus, Pencil, TriangleAlert, ArrowRightLeft, UserRound, MessageSquare, CircleCheck, RotateCcw, Send } from 'lucide-react';
import { incidents } from '../../services/workspace.js';
import { dateTime, duration } from '../../utils/incident.js';

const icons = {
  created: CirclePlus, updated: Pencil, severity_changed: TriangleAlert, status_changed: ArrowRightLeft,
  assigned: UserRound, reassigned: UserRound, comment_added: MessageSquare, resolved: CircleCheck, reopened: RotateCcw,
};

const fieldLabels = {
  title: 'Title', description: 'Description', severity: 'Severity', environment: 'Environment',
  service: 'Affected service', status: 'Status', rootCause: 'Root cause',
  resolution: 'Resolution notes', preventiveAction: 'Preventive action',
  resolvedAt: 'Resolved at', resolvedBy: 'Resolved by', resolutionDurationMs: 'Resolution time',
};

function Changes({ event, names }) {
  const { oldValue, newValue, type } = event;
  if (type === 'assigned' || type === 'reassigned') {
    return <p>{names[oldValue] || 'Unassigned'} → {names[newValue] || 'Former member'}</p>;
  }
  if (!['updated', 'reopened', 'resolved'].includes(type)) return null;
  const values = type === 'reopened' ? oldValue : newValue;
  function display(key, value) {
    if (key === 'resolvedAt') return dateTime(value);
    if (key === 'resolutionDurationMs') return duration(value);
    if (key === 'resolvedBy') return names[value] || 'Former member';
    if (key === 'service') return names[value] || 'Unavailable service';
    return value;
  }
  return <dl className="mt-2 grid gap-1">{Object.entries(values).map(([key, value]) =>
    <div className="flex flex-wrap gap-x-2" key={key}>
      <dt className="font-medium text-slate-700">{fieldLabels[key] ?? 'Detail'}</dt>
      <dd className="whitespace-pre-wrap">{oldValue && type === 'updated' && <>{display(key, oldValue[key])} → </>}{display(key, value)}</dd>
    </div>)}</dl>;
}

export default function Timeline({ item, events, users, services, refresh, action, pending }) {
  const [text, setText] = useState('');
  const names = Object.fromEntries([...users, ...services].map(row => [row._id, row.name]));

  function submit(event) {
    event.preventDefault();
    if (!text.trim()) return;
    action.run(() => incidents.comment(item, text.trim()), 'Comment added', () => {
      setText('');
      refresh();
    });
  }
  return <section className="panel space-y-6 p-5 sm:p-6">
    <h2 className="panel-title">Activity timeline</h2>
    <form onSubmit={submit} className="space-y-3">
      <textarea className="control" aria-label="Investigation comment" placeholder="Add an investigation note…" maxLength={2000} rows={3}
        disabled={pending} value={text} onChange={event => setText(event.target.value)} />
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-slate-500">{text.length} / 2000</span>
        <button className="btn accent" disabled={!text.trim() || pending}><Send size={15} />{pending && text ? 'Posting…' : 'Add comment'}</button>
      </div>
    </form>
    <ol>{events.map(event => {
      const Icon = icons[event.type] || MessageSquare;
      return <li key={event._id} className="relative flex gap-3 pb-6 last:pb-0 [&:not(:last-child)]:before:absolute [&:not(:last-child)]:before:inset-y-0 [&:not(:last-child)]:before:left-4 [&:not(:last-child)]:before:border-l [&:not(:last-child)]:before:border-slate-200">
        <div className="relative grid size-8 shrink-0 place-items-center rounded-full bg-indigo-50 text-indigo-700"><Icon size={15} /></div>
        <div className="min-w-0 flex-1 space-y-1 text-sm wrap-anywhere text-slate-600">
          <div className="flex flex-wrap items-center justify-between gap-1"><strong className="font-semibold text-slate-900">{event.actor?.name ?? 'Former member'}</strong>
            <time className="text-xs" dateTime={event.timestamp}>{dateTime(event.timestamp)}</time></div>
          <p>{event.description}</p>
          <Changes event={event} names={names} />
          {event.comment && <p className="mt-2 rounded-lg bg-slate-50 p-3 whitespace-pre-wrap text-slate-800">{event.comment}</p>}
        </div>
      </li>;
    })}</ol>
  </section>;
}
