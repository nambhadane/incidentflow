import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { useResource, useAction } from '../hooks/useWorkspace.js';
import { incidents } from '../services/workspace.js';
import { canEdit, levels, environments } from '../utils/incident.js';
import IncidentDialog from '../components/incidents/IncidentDialog.jsx';
import { Heading, Controls, Feedback, ResourceState, Empty } from '../components/common/UI.jsx';

function Editor({ item, options, users, user, refresh, refreshing }) {
  const [assigning, setAssigning] = useState(false);
  const choices = users.filter(person => user.role === 'admin' || person._id === user.id);
  const navigate = useNavigate();
  const action = useAction();
  const [errors, setErrors] = useState({});
  const back = item ? '/incidents/' + item._id : '/incidents';
  function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    fields.title = fields.title.trim();
    fields.description = fields.description.trim();
    const invalid = {};
    if (fields.title.length < 5) invalid.title = 'Enter at least 5 characters.';
    if (fields.description.length < 10) invalid.description = 'Describe the impact in at least 10 characters.';
    if (!fields.service) invalid.service = 'Choose the affected service.';
    if (!fields.assignedTo) delete fields.assignedTo;
    setErrors(invalid);
    const first = Object.keys(invalid)[0];
    if (first) {
      event.currentTarget.elements.namedItem(first).focus();
      return;
    }
    if (item && Object.keys(fields).every(key => fields[key] === (key === 'service' ? item.service?._id : item[key]))) {
      navigate(back);
      return;
    }
    action.run(() => item ? incidents.edit(item, fields) : incidents.create(fields),
      item ? 'Changes saved' : 'Incident created', saved => navigate('/incidents/' + saved._id, { replace: true }));
  }
  return <><form className="panel max-w-3xl space-y-5 p-5 sm:p-7" onSubmit={submit} noValidate>
    <label className="label">Incident title *
      <input aria-invalid={Boolean(errors.title)} name="title" className="control" required minLength={5} maxLength={150} defaultValue={item?.title} placeholder="Summarize the issue in 5–150 characters" />
      {errors.title && <span role="alert">{errors.title}</span>}
    </label>
    <label className="label">Description *
      <textarea aria-invalid={Boolean(errors.description)} name="description" rows={5} className="control" required minLength={10} maxLength={5000}
        defaultValue={item?.description} placeholder="What happened, who is affected and when did it start? (10–5,000 characters)" />
      {errors.description && <span role="alert">{errors.description}</span>}
    </label>
    <div className="grid gap-5 sm:grid-cols-2">
      <label className="label">Severity *
        <select className="control" name="severity" defaultValue={item?.severity || 'P3'}>
          {Object.entries(levels).map(([code, label]) => <option key={code} value={code}>{code} · {label}</option>)}
        </select>
      </label>
      <label className="label">Environment *
        <select className="control" name="environment" defaultValue={item?.environment}>
          {environments.map(value => <option key={value}>{value}</option>)}
        </select>
      </label>
      <label className="label">Affected service *
        <select aria-invalid={Boolean(errors.service)} className="control" name="service" required defaultValue={item?.service?._id ?? ''}>
          <option value="">Select a service</option>
          {options.map(service => <option key={service._id} value={service._id}>{service.name}{!service.isActive && ' (inactive)'}</option>)}
        </select>
        {errors.service && <span role="alert">{errors.service}</span>}
      </label>
      {!item ? <label className="label">Assignee
        <select className="control" name="assignedTo">
          <option value="">Unassigned</option>
          {choices.map(person =>
            <option key={person._id} value={person._id}>{person.name}</option>)}
        </select>
      </label> : <div><p className="font-semibold">Assignee</p><p className="mt-3 wrap-anywhere">{item.assignedTo?.name || 'Unassigned'}</p>
        {(user.role === 'admin' || !item.assignedTo) && choices.some(person => person._id !== item.assignedTo?._id) &&
          <button className="text-link mt-1" type="button" disabled={action.busy || refreshing} onClick={() => setAssigning(true)}>Change assignment</button>}</div>}
    </div>
    <Feedback error={action.error} />
    <Controls cancel={() => navigate(back)} busy={action.busy || refreshing} label={item ? 'Save changes' : 'Create incident'} />
  </form>
    {assigning && <IncidentDialog mode="Assign developer" item={item} users={choices}
      close={() => setAssigning(false)} refresh={() => { setAssigning(false); refresh(); }} />}
  </>;
}

export default function IncidentForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const incident = useResource(id && '/incidents/' + id);
  const services = useResource('/services');
  const users = useResource('/users');
  const resources = [incident, services, users];
  if (resources.some(r => r.loading || r.error)) return <ResourceState resources={resources} />;
  const item = incident.data;
  if (item && !canEdit(item, user)) return <Empty title="You can’t edit this incident"><Link to={'/incidents/' + id} className="text-link">View incident</Link></Empty>;
  const options = services.data.filter(service => service.isActive);
  if (item?.service && !options.some(service => service._id === item.service._id)) options.push(item.service);
  return <>
    <Heading title={item ? 'Edit ' + item.incidentId : 'New incident'} subtitle="Describe the impact and identify the affected service. Fields marked * are required." />
    {options.length ? <Editor key={id || 'create'} item={item} user={user} options={options} users={users.data} refresh={incident.reload} refreshing={incident.refreshing} /> :
      <div className="panel"><Empty title="An active service is required">
        {user.role === 'admin' ? <Link className="text-link" to="/services">Go to Services to create or activate a service</Link> :
          'Ask an administrator to create or activate a service before reporting an incident.'}
      </Empty></div>}
  </>;
}
