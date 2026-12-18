import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { CircleAlert, Inbox, Plus, X } from 'lucide-react';
import { initials } from '../../utils/incident.js';
import LoadingSpinner from '../LoadingSpinner.jsx';

export function Avatar({ name, large = false }) {
  return <span aria-hidden="true" className={`inline-grid shrink-0 place-items-center rounded-full bg-indigo-100 font-semibold text-indigo-800 ${large ? 'size-16 text-xl' : 'size-8 text-xs'}`}>{initials(name)}</span>;
}

export function Heading({ title, subtitle, children }) {
  return <div className="flex flex-wrap items-center justify-between gap-4">
    <div className="min-w-0">
      <h1 className="text-[26px] leading-tight font-bold tracking-tight wrap-anywhere sm:text-[29px]">{title}</h1>
      <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
    </div>
    {children}
  </div>;
}

export function NewIncident() {
  return <Link className="btn accent" to="/incidents/new"><Plus size={17} />New Incident</Link>;
}

export function Empty({ title, children }) {
  return <div className="grid justify-items-center gap-2 p-7 text-center">
    <Inbox className="mb-1 size-8 text-slate-400" /><h3 className="font-semibold">{title}</h3>
    <div className="max-w-md text-sm text-slate-600">{children}</div>
  </div>;
}

export function Feedback({ error }) {
  return error ? <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p> : null;
}

export function ResourceState({ resources }) {
  const failed = resources.find(resource => resource.error);
  if (failed) return <div className="panel flex flex-wrap items-center gap-3 p-5" role="alert">
    <CircleAlert size={20} className="text-red-600" />{failed.error}
    <button className="btn" onClick={failed.reload}>Retry</button>
  </div>;
  return <div className="panel space-y-4 p-6" role="status" aria-busy="true">
    <span className="sr-only">Loading…</span>
    <div className="h-4 w-1/3 rounded bg-slate-200" />
    <div className="h-3 w-full rounded bg-slate-100" />
    <div className="h-3 w-2/3 rounded bg-slate-100" />
  </div>;
}

export function Modal({ title, close, busy, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog.showModal();
    dialog.querySelector('input, select, textarea')?.focus();
    return () => {
      dialog.close();
      if (trigger?.isConnected) trigger.focus();
    };
  }, []);
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={event => {
    event.preventDefault();
    if (!busy) close();
  }} className="m-auto max-h-[90dvh] w-[min(94vw,30rem)] rounded-2xl p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/50">
    <div className="mb-5 flex items-center justify-between gap-2">
      <h2 id="dialog-title" className="text-xl font-bold">{title}</h2>
      <button className="icon-btn" type="button" aria-label="Close" disabled={busy} onClick={close}><X size={18} /></button>
    </div>
    {children}
  </dialog>;
}

export function Controls({ cancel, busy, label, danger }) {
  return <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-5">
    <button type="button" className="btn" disabled={busy} onClick={cancel}>Cancel</button>
    <button type="submit" className={danger ? 'btn danger' : 'btn accent'} disabled={busy}>
      {busy && <LoadingSpinner />}{label}
    </button>
  </div>;
}
