import Incident from '../models/Incident.js';
import { nextIncidentId } from '../models/Counter.js';
import { requireActiveService, requireActiveUser } from './references.js';
import { RequestError } from '../utils/http.js';

const references = [
  { path: 'service', select: '_id name isActive' },
  { path: 'reportedBy assignedTo resolvedBy', select: '_id name' },
];

function withActor(events, user) {
  return events.map(event => ({ ...event, actor: user._id }));
}

function assignmentEvent(previous, next) {
  return {
    type: previous ? 'reassigned' : 'assigned',
    description: previous ? 'Incident reassigned.' : 'Incident assigned.',
    oldValue: previous, newValue: next,
  };
}

export async function createIncident(input, user) {
  if (input.assignedTo && user.role !== 'admin' && input.assignedTo !== user.id) {
    throw new RequestError(403, 'Members can only assign themselves.');
  }
  await requireActiveService(input.service);
  if (input.assignedTo) await requireActiveUser(input.assignedTo);
  await Incident.init();
  const incidentId = await nextIncidentId();
  const events = [{
    type: 'created', description: 'Incident reported.',
    newValue: { ...input, incidentId, status: 'Open', severity: input.severity ?? 'P3' },
  }];
  if (input.assignedTo) events.push(assignmentEvent(null, input.assignedTo));
  const incident = await Incident.create({
    ...input, reportedBy: user._id, incidentId, history: withActor(events, user),
  });
  return getIncident(incident._id);
}

export async function getIncident(id, populate = true) {
  const query = Incident.findOne({ _id: id, deletedAt: null });
  if (populate) query.populate(references);
  const incident = await query.lean();
  if (!incident) throw new RequestError(404, 'Incident not found.');
  return incident;
}

export async function listIncidents({ search, page, limit, order, sortBy, ...filters }) {
  const match = { ...filters, deletedAt: null };
  if (filters.status === 'Active') match.status = { $ne: 'Resolved' };
  if (search) {
    const literal = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(literal, 'i');
    match.$or = [{ title: pattern }, { incidentId: pattern }];
  }
  const direction = order === 'asc' ? 1 : -1;
  const [data, total] = await Promise.all([
    Incident.find(match).sort({ [sortBy]: direction, _id: direction })
      .skip((page - 1) * limit).limit(limit).populate(references).lean(),
    Incident.countDocuments(match),
  ]);
  return { success: true, data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function editDetails(incident, input, user) {
  const assignee = String(incident.assignedTo) === user.id;
  const ownReport = !incident.assignedTo && String(incident.reportedBy) === user.id;
  if (user.role !== 'admin' && !assignee && !ownReport) {
    throw new RequestError(403, 'You cannot edit this incident.');
  }
  const changes = {};
  const before = {};
  for (const [field, value] of Object.entries(input)) {
    if (String(incident[field]) !== value) {
      before[field] = incident[field];
      changes[field] = value;
    }
  }
  if (!Object.keys(changes).length) throw new RequestError(400, 'No changes supplied.');
  if (changes.service) await requireActiveService(changes.service);
  const events = [{
    type: 'updated', description: 'Updated ' + Object.keys(changes).join(', ') + '.',
    oldValue: before, newValue: changes,
  }];
  if (changes.severity) {
    events.push({
      type: 'severity_changed', description: `Severity changed from ${incident.severity} to ${changes.severity}.`,
      oldValue: incident.severity, newValue: changes.severity,
    });
  }
  return { changes, events };
}

export async function assignIncident(incident, assignedTo, user) {
  if (user.role !== 'admin') {
    if (assignedTo !== user.id) throw new RequestError(403, 'Members can only claim for themselves.');
    if (incident.assignedTo) throw new RequestError(409, 'This incident is already assigned.');
  }
  if (String(incident.assignedTo) === assignedTo) throw new RequestError(409, 'Already assigned to this user.');
  await requireActiveUser(assignedTo);
  return { changes: { assignedTo }, events: [assignmentEvent(incident.assignedTo, assignedTo)] };
}

// A version check, field changes and activity append share one MongoDB write.
// A competing change invalidates the permissions and prior values we just read.
export async function commitChange(incident, user, { changes, events, remove = [] }) {
  const update = {
    $set: changes,
    $inc: { version: 1 },
    $push: { history: { $each: withActor(events, user) } },
  };
  if (remove.length) update.$unset = Object.fromEntries(remove.map(field => [field, 1]));
  const saved = await Incident.findOneAndUpdate(
    { _id: incident._id, version: incident.version, deletedAt: null },
    update, { returnDocument: 'after', runValidators: true },
  ).populate(references).lean();
  if (!saved) throw new RequestError(409, 'Incident changed. Refresh and try again.');
  return saved;
}

export async function addComment(id, comment, user) {
  // Concurrent comments only append, so both can succeed without replacing history.
  const event = { type: 'comment_added', actor: user._id, comment, description: 'Comment added.' };
  const saved = await Incident.findOneAndUpdate(
    { _id: id, deletedAt: null },
    { $push: { history: event }, $inc: { version: 1 } },
    { returnDocument: 'after', runValidators: true, projection: { history: { $slice: -1 }, _id: 1 } },
  ).populate('history.actor', '_id name').lean();
  if (!saved) throw new RequestError(404, 'Incident not found.');
  return saved.history.at(-1);
}

export async function activity(id) {
  const incident = await Incident.findOne({ _id: id, deletedAt: null })
    .select('history').populate('history.actor', '_id name').lean();
  if (!incident) throw new RequestError(404, 'Incident not found.');
  // Preserve insertion order for events that share the same millisecond.
  return incident.history.sort((a, b) => a.timestamp - b.timestamp);
}
