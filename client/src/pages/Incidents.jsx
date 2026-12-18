import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RotateCcw, Search } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useResource } from '../hooks/useWorkspace.js';
import { Heading, Empty, NewIncident, ResourceState } from '../components/common/UI.jsx';
import IncidentTable from '../components/incidents/IncidentTable.jsx';
import { environments, stages, levels } from '../utils/incident.js';

export default function Incidents({ mine = false }) {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const timer = useRef(null);
  const search = useRef(null);
  const query = new URLSearchParams(params);
  if (mine) query.set('assignedTo', user.id);
  const rows = useResource('/incidents?' + query);
  const services = useResource('/services');
  const people = useResource(mine ? null : '/users');
  const page = rows.pagination;
  const beyondLastPage = page && page.page > Math.max(1, page.totalPages);
  const hasFilters = ['search', 'severity', 'status', 'environment', 'service', 'assignedTo', 'reportedBy'].some(key => params.has(key));

  useEffect(() => {
    search.current.value = params.get('search') || '';
    return () => clearTimeout(timer.current);
  }, [params]);

  function change(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    const term = search.current.value.trim();
    if (term) next.set('search', term);
    else next.delete('search');
    setParams(next, { replace: key === 'search' });
  }

  function filter(key, label, options) {
    return <select className="control" aria-label={label} value={params.get(key) || ''} onChange={event => change(key, event.target.value)}>
      <option value="">{label}</option>
      {options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
    </select>;
  }

  return <>
    <Heading title={mine ? 'My Incidents' : 'Incidents'} subtitle={mine ? 'Incidents assigned to you.' : 'Search and manage incidents across your team.'}>
      <NewIncident />
    </Heading>
    <section className="panel overflow-hidden">
      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-[1_1_250px]">
            <Search size={17} className="absolute top-3 left-3 text-slate-500" />
            <input className="control pl-10!" aria-label="Search incidents" placeholder="Search by title or incident ID" type="search" maxLength={150}
              ref={search} defaultValue={params.get('search') || ''} onChange={event => {
                const term = event.target.value.trim();
                clearTimeout(timer.current);
                timer.current = setTimeout(() => change('search', term), 300);
              }} />
          </div>
          <select aria-label="Sort by" className="control w-auto! max-w-full" value={params.get('sortBy') || 'createdAt'}
            onChange={event => change('sortBy', event.target.value)}>
            <option value="createdAt">Created date</option><option value="updatedAt">Updated date</option>
            <option value="severity">Severity</option><option value="title">Title</option><option value="status">Status</option>
            <option value="incidentId">Incident ID</option><option value="resolvedAt">Resolved date</option>
          </select>
          <select className="control w-auto!" aria-label="Sort direction" value={params.get('order') || 'desc'} onChange={event => change('order', event.target.value)}>
            <option value="desc">Descending</option><option value="asc">Ascending</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:flex">
          {filter('severity', 'Severity', Object.entries(levels).map(([code, label]) => [code, code + ' ' + label]))}
          {filter('status', 'Status', ['Active', ...stages].map(value => [value, value]))}
          {filter('environment', 'Environment', environments.map(value => [value, value]))}
          {filter('service', 'Service', (services.data ?? []).map(item => [item._id, item.name]))}
          {!mine && filter('assignedTo', 'Assignee', (people.data ?? []).map(item => [item._id, item.name]))}
          <button className="btn" onClick={() => { clearTimeout(timer.current); search.current.value = ''; setParams({}); }}><RotateCcw size={15} />Reset</button>
        </div>
      </div>
      {[services, people].some(r => r.error) && <ResourceState resources={[services, people]} />}
      {!rows.data ? <ResourceState resources={[rows]} /> : rows.data.length ? <IncidentTable rows={rows.data} /> :
        <Empty title={beyondLastPage ? 'Page no longer available' : hasFilters ? 'No matching incidents' : mine ? 'No incidents assigned to you' : 'No incidents yet'}>
          {beyondLastPage ? <button className="text-link" onClick={() => change('page', 1)}>Return to the first page</button> :
            hasFilters ? 'Try a different search or reset the filters.' : 'New reports will appear here.'}
        </Empty>}
      {page && !beyondLastPage && <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 p-4 text-xs text-slate-600">
        <span>{page.total} {page.total === 1 ? 'result' : 'results'}</span>
        <div className="flex flex-wrap items-center gap-2">
          <select className="control w-auto! text-xs!" aria-label="Page size" value={page.limit} onChange={event => change('limit', event.target.value)}>
            {[...new Set([5, 10, 20, 50, 100, page.limit])].map(size => <option value={size} key={size}>{size} per page</option>)}
          </select>
          <button className="icon-btn" disabled={page.page === 1} aria-label="Previous page" onClick={() => change('page', page.page - 1)}><ChevronLeft size={16} /></button>
          <span aria-live="polite">Page {page.page} of {Math.max(1, page.totalPages)}</span>
          <button className="icon-btn" disabled={page.page >= page.totalPages} aria-label="Next page" onClick={() => change('page', page.page + 1)}><ChevronRight size={16} /></button>
        </div>
      </footer>}
    </section>
  </>;
}
