import { useState } from 'react';
import { Boxes, Plus, Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { useAction, useResource } from '../hooks/useWorkspace.js';
import { services } from '../services/workspace.js';
import { Avatar, Controls, Empty, Feedback, Heading, Modal, ResourceState } from '../components/common/UI.jsx';

function ServiceDialog({ mode, item, close, users, refresh }) {
  const { busy, run, error } = useAction();
  const [invalid, setInvalid] = useState('');
  const toggle = mode === 'toggle';
  const deactivate = toggle && item.isActive;
  const title = toggle ? (deactivate ? 'Deactivate service' : 'Activate service') : item ? 'Edit service' : 'Create service';
  function submit(event) {
    event.preventDefault();
    setInvalid('');
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    if (toggle) fields.isActive = !item.isActive;
    else {
      fields.name = fields.name.trim();
      if (!fields.name) return setInvalid('Enter a service name.');
      if (fields.owner === item?.owner?._id) delete fields.owner;
    }
    run(() => item ? services.edit(item, fields) : services.create(fields),
      item ? 'Service updated' : 'Service created', () => { close(); refresh(); });
  }
  return <Modal title={title} close={close} busy={busy}>
    <form onSubmit={submit} className="space-y-5">
      {toggle ? <p className="wrap-anywhere">{item.name} will {deactivate ? 'no longer be available for new incidents. Existing links will be preserved.' : 'be available for new incidents.'}</p> : <>
        <label className="label">Service name *
          <input className="control" name="name" required maxLength={100} defaultValue={item?.name} />
          {invalid && <span role="alert">{invalid}</span>}
        </label>
        <label className="label">Description
          <textarea className="control" name="description" rows={4} maxLength={500} defaultValue={item?.description} />
        </label>
        <label className="label">Owner *
          <select className="control" name="owner" required defaultValue={item?.owner?._id}>
            {users.map(person => <option key={person._id} value={person._id}>{person.name}</option>)}
          </select>
        </label>
      </>}
      <Feedback error={error} />
      <Controls cancel={close} busy={busy} label={mode === 'edit' ? 'Save changes' : title} danger={deactivate} />
    </form>
  </Modal>;
}

export default function Services() {
  const { user } = useAuth();
  const admin = user.role === 'admin';
  const records = useResource('/services');
  const directory = useResource(admin ? '/users' : null);
  const [dialog, setDialog] = useState(null);
  const users = directory.data?.slice().sort((a, b) => Number(b._id === user.id) - Number(a._id === user.id));
  const owner = dialog?.item?.owner;
  if (owner && users && !users.some(person => person._id === owner._id)) {
    users.push({ ...owner, name: owner.name + ' (inactive)' });
  }
  if (!records.data || (admin && !users)) return <ResourceState resources={[records, directory]} />;
  return <>
    <Heading title="Services" subtitle="Ownership and active incident counts for your team’s services.">
      {admin && <button className="btn accent" onClick={() => setDialog({ mode: 'create' })}><Plus size={17} />New service</button>}
    </Heading>
    {!records.data.length && <div className="panel"><Empty title="No active services">
      {admin ? 'Choose New service to create your first service before reporting an incident.' : 'Ask an administrator to create or activate a service.'}
    </Empty></div>}
    <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
      {records.data.map(item => <section key={item._id} className="panel flex flex-col gap-4 p-5">
        <div className="flex items-center justify-between">
          <span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600"><Boxes size={21} /></span>
          <span className={'badge ' + (item.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600')}>{item.isActive ? 'Active' : 'Inactive'}</span>
        </div>
        <div className="flex-1 wrap-anywhere"><h2 className="panel-title">{item.name}</h2>
          <p className="mt-1 whitespace-pre-wrap text-slate-600">{item.description || 'No description provided.'}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2"><Avatar name={item.owner?.name || '?'} />
            <div className="min-w-0"><span className="text-xs text-slate-500">Owner</span><p className="truncate">{item.owner?.name ?? 'Unknown'}</p></div>
          </div>
          <Link className="text-link" to={'/incidents?status=Active&service=' + item._id}>{item.activeIncidents} active {item.activeIncidents === 1 ? 'incident' : 'incidents'}</Link>
        </div>
        {admin && <div className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-4">
          <button className="btn" disabled={records.refreshing} onClick={() => setDialog({ mode: 'edit', item })}><Pencil size={15} />Edit</button>
          <button className="btn" disabled={records.refreshing} onClick={() => setDialog({ mode: 'toggle', item })}>{item.isActive ? 'Deactivate' : 'Activate'}</button>
        </div>}
      </section>)}
    </div>
    {dialog && <ServiceDialog {...dialog} close={() => setDialog(null)} users={users} refresh={records.reload} />}
  </>;
}
