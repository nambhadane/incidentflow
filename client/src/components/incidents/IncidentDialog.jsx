import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal, Controls, Feedback } from '../common/UI.jsx';
import { useAction } from '../../hooks/useWorkspace.js';
import { incidents } from '../../services/workspace.js';

export default function IncidentDialog({ mode, item, users, close, refresh }) {
  const action = useAction();
  const navigate = useNavigate();
  const [invalid, setInvalid] = useState({});
  const removing = mode === 'Delete incident';
  const resolving = mode === 'Resolve incident';
  const reopening = mode === 'Reopen incident';

  function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const issues = {};
    for (const key of Object.keys(fields)) {
      fields[key] = fields[key].trim();
      if (key !== 'preventiveAction' && !fields[key]) issues[key] = 'This field is required.';
    }
    if (!fields.preventiveAction) delete fields.preventiveAction;
    setInvalid(issues);
    const first = Object.keys(issues)[0];
    if (first) {
      event.currentTarget.elements.namedItem(first).focus();
      return;
    }
    if (removing) return action.run(() => incidents.remove(item), 'Incident deleted', () => navigate('/incidents', { replace: true }));
    if (resolving || reopening) {
      fields.status = resolving ? 'Resolved' : 'Investigating';
      return action.run(() => incidents.advance(item, fields), resolving ? 'Incident resolved' : 'Incident reopened', refresh);
    }
    action.run(() => incidents.assign(item, fields.assignedTo), 'Assignment updated', refresh);
  }

  function notes(name, label) {
    return <label className="label">{label}
      <textarea className="control" aria-invalid={Boolean(invalid[name])} name={name} rows={3} required={name !== 'preventiveAction'} maxLength={name === 'reason' ? 2000 : 5000} />
      {invalid[name] && <span role="alert">{invalid[name]}</span>}
    </label>;
  }
  return <Modal title={mode} close={close} busy={action.busy}>
    <form onSubmit={submit} noValidate className="space-y-4">
      <p className="text-sm wrap-anywhere text-slate-600">{item.incidentId} · {item.title}</p>
      {removing ? <p>This removes the incident from lists, search results and analytics. Its history will be retained.</p>
        : resolving ? <>
          {notes('rootCause', 'Root cause *')}{notes('resolution', 'Resolution notes *')}{notes('preventiveAction', 'Preventive action')}
        </> : reopening ? <>
          <p>Return this incident to Investigating and archive the previous resolution?</p>
          {notes('reason', 'Reopening reason *')}
        </> : <label className="label">Assign to *
          <select className="control" required name="assignedTo">
            <option value="">Select a developer</option>
            {users.filter(person => person._id !== item.assignedTo?._id).map(person =>
              <option key={person._id} value={person._id}>{person.name}</option>)}
          </select>
          {invalid.assignedTo && <span role="alert">{invalid.assignedTo}</span>}
        </label>}
      <Feedback error={action.error} />
      <Controls cancel={close} busy={action.busy} label={resolving ? 'Confirm resolution' : reopening ? 'Confirm reopening' : removing ? 'Confirm deletion' : 'Save assignment'} danger={removing} />
    </form>
  </Modal>;
}
