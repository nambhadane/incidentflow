import { RequestError } from '../utils/http.js';

const nextStatus = {
  Open: 'Investigating',
  Investigating: 'Identified',
  Identified: 'Monitoring',
  Monitoring: 'Resolved',
  Resolved: 'Investigating',
};

const resolutionFields = ['rootCause', 'resolution', 'preventiveAction', 'resolvedAt', 'resolvedBy', 'resolutionDurationMs'];

export function statusChange(incident, input, user, now = new Date()) {
  const from = incident.status;
  const { status, reason, rootCause, resolution, preventiveAction } = input;
  const reopening = from === 'Resolved';
  if (reopening && user.role !== 'admin') throw new RequestError(403, 'Only admins can reopen incidents.');
  if (!reopening && user.role !== 'admin' && String(incident.assignedTo) !== user.id) {
    throw new RequestError(403, 'Only the assignee or an admin can change status.');
  }
  if (nextStatus[from] !== status) throw new RequestError(400, 'Invalid status transition.');
  if (!reopening && reason) throw new RequestError(400, 'A reason applies only to reopening.');
  if (status !== 'Resolved' && (rootCause || resolution || preventiveAction)) {
    throw new RequestError(400, 'Resolution details apply only when resolving.');
  }

  const changes = { status };
  const events = [{
    type: 'status_changed', description: `Status changed from ${from} to ${status}.`,
    oldValue: from, newValue: status,
  }];

  if (status === 'Resolved') {
    if (!rootCause || !resolution) throw new RequestError(400, 'Root cause and resolution are required.');
    Object.assign(changes, {
      rootCause, resolution, resolvedAt: now, resolvedBy: user._id,
      resolutionDurationMs: now - incident.createdAt,
    });
    if (preventiveAction) changes.preventiveAction = preventiveAction;
    events.push({ type: 'resolved', description: 'Incident resolved.', newValue: changes });
  }
  if (reopening) {
    if (!reason) throw new RequestError(400, 'A reopening reason is required.');
    const previous = { status: from };
    for (const field of resolutionFields) previous[field] = incident[field];
    events.push({
      type: 'reopened', description: 'Incident reopened for investigation.',
      oldValue: previous, newValue: status, comment: reason,
    });
    return { changes, events, remove: resolutionFields };
  }
  return { changes, events };
}
