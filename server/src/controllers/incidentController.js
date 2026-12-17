import * as incidents from '../services/incidentService.js';
import { statusChange } from '../services/incidentWorkflow.js';
import { checkVersion } from '../utils/http.js';
import { parse, incidentInput, incidentPatch, transition, assignment, filters, comment } from '../validators/workspaceValidator.js';

export async function create(req, res) {
  const data = await incidents.createIncident(parse(incidentInput, req.body), req.user);
  res.status(201).json({ success: true, data });
}

export async function list(req, res) {
  res.json(await incidents.listIncidents(parse(filters, req.query)));
}

export async function detail(req, res) {
  const data = await incidents.getIncident(req.params.id);
  res.json({ success: true, data });
}

async function current(req) {
  const incident = await incidents.getIncident(req.params.id, false);
  checkVersion(req, incident);
  return incident;
}

export async function edit(req, res) {
  const input = parse(incidentPatch, req.body);
  const incident = await current(req);
  const change = await incidents.editDetails(incident, input, req.user);
  const data = await incidents.commitChange(incident, req.user, change);
  res.json({ success: true, data });
}

export async function assign(req, res) {
  const { assignedTo } = parse(assignment, req.body);
  const incident = await current(req);
  const change = await incidents.assignIncident(incident, assignedTo, req.user);
  const data = await incidents.commitChange(incident, req.user, change);
  res.json({ success: true, data });
}

export async function status(req, res) {
  const input = parse(transition, req.body);
  const incident = await current(req);
  const change = statusChange(incident, input, req.user);
  const data = await incidents.commitChange(incident, req.user, change);
  res.json({ success: true, data });
}

export async function remove(req, res) {
  const incident = await current(req);
  await incidents.commitChange(incident, req.user, {
    changes: { deletedAt: new Date() },
    events: [{ type: 'deleted', description: 'Incident deleted.', oldValue: false, newValue: true }],
  });
  res.json({ success: true, data: { incidentId: incident.incidentId } });
}

export async function addComment(req, res) {
  const input = parse(comment, req.body);
  const data = await incidents.addComment(req.params.id, input.comment, req.user);
  res.status(201).json({ success: true, data });
}

export async function activity(req, res) {
  const data = await incidents.activity(req.params.id);
  res.json({ success: true, data });
}
