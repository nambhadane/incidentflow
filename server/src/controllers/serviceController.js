import Incident from '../models/Incident.js';
import Service from '../models/Service.js';
import User from '../models/User.js';
import { checkVersion, RequestError } from '../utils/http.js';
import { parse, serviceInput, servicePatch } from '../validators/workspaceValidator.js';
import { requireActiveUser } from '../services/references.js';

const users = { path: 'owner createdBy', select: '_id name' };

function visibleServices(user) {
  return user.role === 'admin' ? {} : { isActive: true };
}

export async function listUsers(req, res) {
  const data = await User.find({ isActive: true }).select('_id name').sort({ name: 1, _id: 1 });
  res.json({ success: true, data });
}

export async function listServices(req, res) {
  const [services, totals] = await Promise.all([
    Service.find(visibleServices(req.user)).sort({ name: 1 }).populate(users).lean(),
    Incident.aggregate([
      { $match: { deletedAt: null, status: { $ne: 'Resolved' } } },
      { $group: { _id: '$service', count: { $sum: 1 } } },
    ]),
  ]);
  const counts = new Map(totals.map(row => [String(row._id), row.count]));
  const data = services.map(service => ({ ...service, activeIncidents: counts.get(String(service._id)) ?? 0 }));
  res.json({ success: true, data });
}

export async function getService(req, res) {
  const data = await Service.findOne({ _id: req.params.id, ...visibleServices(req.user) }).populate(users);
  if (!data) throw new RequestError(404, 'Service not found.');
  res.json({ success: true, data });
}

export async function createService(req, res) {
  const input = parse(serviceInput, req.body);
  if (input.owner) await requireActiveUser(input.owner);
  await Service.init();
  const service = await Service.create({ ...input, owner: input.owner ?? req.user.id, createdBy: req.user.id });
  res.status(201).json({ success: true, data: await service.populate(users) });
}

export async function updateService(req, res) {
  const input = parse(servicePatch, req.body);
  const service = await Service.findById(req.params.id);
  if (!service) throw new RequestError(404, 'Service not found.');
  checkVersion(req, service);
  if (input.owner) await requireActiveUser(input.owner);
  service.set(input);
  await service.save();
  res.json({ success: true, data: await service.populate(users) });
}
