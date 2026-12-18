import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import User from '../src/models/User.js';
import Incident from '../src/models/Incident.js';
import Service from '../src/models/Service.js';

const origin = 'http://localhost:5173';
const config = {
  NODE_ENV: 'test', CLIENT_URL: origin, JWT_SECRET: randomBytes(32).toString('hex'),
  BCRYPT_SALT_ROUNDS: 10,
};
const app = createApp(config);
const missing = new mongoose.Types.ObjectId().toString();
let mongo, admin, alice, bob, inactive, service, input;

async function account(name) {
  const agent = request.agent(app);
  const result = await agent.post('/api/auth/register').set('Origin', origin).send({
    name, email: name + '@example.org', password: randomBytes(16).toString('hex'),
  }).expect(201);
  return { agent, id: result.body.user.id };
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create({ instance: { ip: '127.0.0.1' } });
  await connectDatabase(mongo.getUri('incidentflow_workspace_test'));
  await Promise.all([User.init(), Service.init(), Incident.init()]);
  admin = await account('Admin');
  alice = await account('Alice');
  bob = await account('Bob');
  inactive = await account('Inactive');
  await User.updateOne({ _id: admin.id }, { role: 'admin' });
  await User.updateOne({ _id: inactive.id }, { isActive: false });
});

beforeEach(async () => {
  await Incident.deleteMany({});
  await Service.deleteMany({});
  service = (await api(admin, 'post', '/services', { name: 'Payment API' }).expect(201)).body.data;
  input = {
    title: 'Payment failures', description: 'Checkout requests fail intermittently.',
    environment: 'Production', service: service._id,
  };
});

afterAll(async () => {
  try {
    await disconnectDatabase();
  } finally {
    await mongo?.stop();
  }
});

function api(user, method, path, body) {
  const call = user.agent[method]('/api' + path).set('Origin', origin);
  return body ? call.send(body) : call;
}

async function report(fields = {}, user = alice) {
  return (await api(user, 'post', '/incidents', { ...input, ...fields }).expect(201)).body.data;
}

const path = incident => '/incidents/' + incident._id;
const patch = (user, item, data) => api(user, 'patch', path(item), data);
const assign = (user, item, assignedTo) => api(user, 'patch', path(item) + '/assign', { assignedTo });
const status = (user, item, value, extra = {}) =>
  api(user, 'patch', path(item) + '/status', { status: value, ...extra });
const timeline = async item => (await api(alice, 'get', path(item) + '/activity').expect(200)).body.data;
const comment = (user, item, text) => api(user, 'post', path(item) + '/comments', { comment: text });
const list = (query = {}) => api(alice, 'get', '/incidents').query(query);
const resolution = { rootCause: 'Bad deploy', resolution: 'Rolled back', preventiveAction: 'Canary check' };

async function monitoring() {
  const item = await report({ assignedTo: alice.id });
  for (const state of ['Investigating', 'Identified', 'Monitoring']) {
    await status(alice, item, state).expect(200);
  }
  return item;
}

it('requires authentication on team resources', async () => {
  for (const route of ['incidents', 'services', 'users']) {
    await request(app).get('/api/' + route).expect(401);
  }
  await request(app).post('/api/incidents').set('Origin', origin).send(input).expect(401);
});

it('supports authenticated PATCH and DELETE preflights', async () => {
  await request(app).options('/api/incidents').set('Origin', origin)
    .set('Access-Control-Request-Method', 'PATCH').expect(204)
    .expect('Access-Control-Allow-Methods', /PATCH,DELETE/);
});

it('returns only names and IDs of active users', async () => {
  const { body } = await api(alice, 'get', '/users').expect(200);
  expect(body.data.map(user => user.name)).toEqual(['Admin', 'Alice', 'Bob']);
  for (const user of body.data) expect(Object.keys(user).sort()).toEqual(['_id', 'name']);
});

it('creates, fetches and updates services with safe owner fields', async () => {
  const result = await api(admin, 'post', '/services', { name: '  Search API ', owner: alice.id }).expect(201);
  const created = result.body.data;
  expect(created.owner).toEqual({ _id: alice.id, name: 'Alice' });
  expect(created.createdBy._id).toBe(admin.id);
  const url = '/services/' + created._id;
  await api(admin, 'patch', url, { description: 'Search cluster' }).expect(200);
  expect((await api(bob, 'get', url)).body.data).toMatchObject({ name: 'Search API', description: 'Search cluster' });
  await api(admin, 'patch', url, { name: 'Rename' }).set('If-Match', '0').expect(409);
});

it('rejects case-insensitive duplicate service names', async () => {
  await api(admin, 'post', '/services', { name: ' payment api ' }).expect(409);
});

it('rejects invalid services and inactive owners', async () => {
  for (const body of [{ name: '  ' }, { name: 'New', description: 'a'.repeat(501) }, { name: 'New', owner: inactive.id }]) {
    await api(admin, 'post', '/services', body).expect(400);
  }
});

it('prevents member service creation, edits and deactivation', async () => {
  await api(alice, 'post', '/services', { name: 'Unauthorized' }).expect(403);
  await api(alice, 'patch', '/services/' + service._id, { isActive: false }).expect(403);
});

it('retains historical service references while blocking new links', async () => {
  const item = await report();
  const url = '/services/' + service._id;
  await api(admin, 'patch', url, { isActive: false }).expect(200);
  await api(alice, 'get', url).expect(404);
  expect((await api(alice, 'get', '/services')).body.data).toHaveLength(0);
  expect((await api(alice, 'get', path(item))).body.data.service.isActive).toBe(false);
  await api(alice, 'post', '/incidents', input).expect(400);
  await api(admin, 'patch', url, { isActive: true }).expect(200);
  await api(alice, 'get', url).expect(200);
});

it('seeds only missing services, preserving deactivation and ownership', async () => {
  await api(admin, 'patch', '/services/' + service._id, { owner: alice.id, isActive: false }).expect(200);
  const seed = () => execFileSync(process.execPath, ['scripts/seed-services.js', '--confirm'], {
    env: { ...process.env, ...config, PORT: '5000', MONGODB_URI: mongo.getUri('incidentflow_workspace_test') },
    stdio: 'ignore',
    timeout: 15000,
  });
  seed();
  seed();
  expect(await Service.countDocuments()).toBe(6);
  const original = await Service.findById(service._id);
  expect(original.isActive).toBe(false);
  expect(String(original.owner)).toBe(alice.id);
}, 35000);

it('sets server-managed incident defaults and populates safe fields', async () => {
  const item = await report();
  expect(item.incidentId).toMatch(/^INC-\d{4,}$/);
  expect(item).toMatchObject({ status: 'Open', severity: 'P3', assignedTo: null, version: 0 });
  expect(item.reportedBy).toEqual({ _id: alice.id, name: 'Alice' });
  expect(item.service).toEqual({ _id: service._id, name: service.name, isActive: true });
  expect(item.history).toBeUndefined();
  expect((await api(bob, 'get', path(item)).expect(200)).body.data).toEqual(item);
});

it('allocates unique sequential numbers during parallel creation', async () => {
  const items = await Promise.all(Array.from({ length: 10 }, () => report()));
  const numbers = items.map(item => Number(item.incidentId.slice(4))).sort((a, b) => a - b);
  expect(numbers).toEqual(numbers.map((_, index) => numbers[0] + index));
});

it.each([
  ['title', 'oops'], ['description', 'short'], ['environment', 'QA'], ['severity', 'P0'],
  ['service', missing], ['service', 'invalid'], ['assignedTo', missing],
  ['reportedBy', missing], ['incidentId', 'INC-1234'], ['history', []], ['status', 'Resolved'],
])('rejects invalid or protected creation field %s', async (key, value) => {
  await api(admin, 'post', '/incidents', { ...input, [key]: value }).expect(400);
});

it('rejects invalid identifiers and missing resources', async () => {
  for (const resource of ['incidents', 'services']) {
    await api(alice, 'get', '/' + resource + '/bad').expect(400);
    await api(alice, 'get', '/' + resource + '/' + missing).expect(404);
  }
});

it('allows reporter detail edits until assignment, then only the assignee and admins', async () => {
  const item = await report();
  await patch(bob, item, { severity: 'P2' }).expect(403);
  await patch(alice, item, { severity: 'P1', title: 'Checkout failed' }).expect(200);
  await assign(admin, item, bob.id).expect(200);
  await patch(alice, item, { severity: 'P2' }).expect(403);
  await patch(bob, item, { severity: 'P2' }).expect(200);
  await patch(admin, item, { environment: 'Staging' }).expect(200);
  const events = await timeline(item);
  expect(events.map(e => e.type)).toEqual(['created', 'updated', 'severity_changed', 'assigned', 'updated', 'severity_changed', 'updated']);
  expect(events[2]).toMatchObject({ oldValue: 'P3', newValue: 'P1', actor: { _id: alice.id } });
});

it('rejects protected updates, unknown fields and empty patches', async () => {
  const item = await report();
  for (const key of ['reportedBy', 'assignedTo', 'createdAt', 'updatedAt', 'incidentId', 'status', 'history',
    'resolvedAt', 'resolvedBy', 'resolution', 'deletedAt', 'version', '$set']) {
    await patch(admin, item, { [key]: 'invalid' }).expect(400);
  }
  await patch(admin, item, {}).expect(400);
  expect(await timeline(item)).toHaveLength(1);
});

it('rejects stale and competing edits without extra activity', async () => {
  const item = await report();
  const responses = await Promise.all(['P1', 'P2'].map(severity =>
    patch(admin, item, { severity }).set('If-Match', '"0"')));
  expect(responses.map(r => r.status).sort()).toEqual([200, 409]);
  await patch(admin, item, { severity: 'P4' }).set('If-Match', '0').expect(409);
  expect(await timeline(item)).toHaveLength(3);
});

it('restricts assignment to authorized actors and active users', async () => {
  const item = await report();
  await api(alice, 'post', '/incidents', { ...input, assignedTo: bob.id }).expect(403);
  await assign(alice, item, bob.id).expect(403);
  for (const id of [inactive.id, missing, 'invalid']) await assign(admin, item, id).expect(400);
  await assign(admin, item, bob.id).expect(200);
  await assign(admin, item, alice.id).expect(200);
  expect((await timeline(item)).at(-1)).toMatchObject({ type: 'reassigned', oldValue: bob.id, newValue: alice.id });
});

it('allows only one simultaneous claim', async () => {
  const item = await report();
  const results = await Promise.all([assign(bob, item, bob.id), assign(alice, item, alice.id)]);
  expect(results.map(r => r.status).sort()).toEqual([200, 409]);
  expect((await timeline(item)).filter(e => e.type === 'assigned')).toHaveLength(1);
});

it('rejects skipped transitions and unauthorized status changes', async () => {
  const item = await report();
  await status(alice, item, 'Investigating').expect(403);
  await status(admin, item, 'Monitoring').expect(400);
  await status(admin, item, 'Investigating', resolution).expect(400);
  await status(admin, item, 'Investigating').expect(200);
  await status(admin, item, 'Open').expect(400);
});

it('requires resolution details before closing', async () => {
  const item = await monitoring();
  await status(alice, item, 'Resolved', { rootCause: 'Problem' }).expect(400);
  await status(alice, item, 'Resolved', { resolution: 'Fixed', rootCause: ' ' }).expect(400);
});

it('resolves, records duration and preserves prior resolution on admin reopen', async () => {
  const item = await monitoring();
  const closed = (await status(alice, item, 'Resolved', resolution).expect(200)).body.data;
  expect(closed.resolvedBy._id).toBe(alice.id);
  expect(closed.resolutionDurationMs).toBe(Date.parse(closed.resolvedAt) - Date.parse(item.createdAt));
  await status(alice, item, 'Investigating', { reason: 'Regressed' }).expect(403);
  await status(admin, item, 'Investigating').expect(400);
  const reopened = (await status(admin, item, 'Investigating', { reason: 'Regressed' }).expect(200)).body.data;
  expect(reopened.status).toBe('Investigating');
  for (const field of [...Object.keys(resolution), 'resolvedAt', 'resolvedBy', 'resolutionDurationMs']) {
    expect(reopened[field]).toBeUndefined();
  }
  const events = await timeline(item);
  expect(events.at(-1)).toMatchObject({
    type: 'reopened', comment: 'Regressed', actor: { _id: admin.id },
    oldValue: { ...resolution, resolvedAt: closed.resolvedAt, resolvedBy: alice.id },
  });
  expect(events.filter(e => e.type === 'status_changed')).toHaveLength(5);
});

it('accepts simultaneous plain-text comments in history order from any team member', async () => {
  const item = await report({ assignedTo: alice.id });
  const responses = await Promise.all([' Observed 2 < 3 ', 'Second note'].map(text => comment(bob, item, text).expect(201)));
  const events = await timeline(item);
  const notes = events.filter(event => event.type === 'comment_added');
  expect(notes.map(note => note.comment).sort()).toEqual(['Observed 2 < 3', 'Second note']);
  expect(responses.map(r => r.body.data._id).sort()).toEqual(notes.map(note => note._id).sort());
  expect(notes[0].actor).toEqual({ _id: bob.id, name: 'Bob' });
  expect(events.every(e => e.timestamp && e.description)).toBe(true);
});

it('rejects empty, oversized and forged comments', async () => {
  const item = await report();
  for (const value of [' ', 'x'.repeat(2001), { text: 'invalid' }]) await comment(bob, item, value).expect(400);
  await api(bob, 'post', path(item) + '/comments', { comment: 'Note', actor: admin.id }).expect(400);
});

it('searches by ID and title and treats regex characters literally', async () => {
  const item = await report({ title: 'Timeout [v2].*' });
  await report();
  for (const search of [item.incidentId.toLowerCase(), '[v2].*', 'TIMEOUT', '.*']) {
    const result = await list({ search }).expect(200);
    expect(result.body.data.map(record => record._id)).toEqual([item._id]);
  }
});

it('combines all supported filters', async () => {
  const item = await report({ assignedTo: alice.id, severity: 'P1' });
  await report();
  const result = await list({
    severity: 'P1', status: 'Open', environment: 'Production', assignedTo: alice.id,
    reportedBy: alice.id, service: service._id, search: 'pay',
  }).expect(200);
  expect(result.body.data.map(record => record._id)).toEqual([item._id]);
});

it('paginates stably with default and explicit ordering', async () => {
  await report();
  await report();
  const latest = await report();
  const result = (await list().expect(200)).body;
  expect(result.pagination).toEqual({ page: 1, limit: 10, total: 3, totalPages: 1 });
  expect(result.data[0]._id).toBe(latest._id);
  const query = { limit: 2, sortBy: 'severity', order: 'asc' };
  const first = (await list(query)).body;
  const second = (await list({ ...query, page: 2 })).body;
  expect(second.pagination.totalPages).toBe(2);
  expect(new Set([...first.data, ...second.data].map(row => row._id)).size).toBe(3);
});

it('rejects invalid filters, injection attempts and unbounded pagination', async () => {
  for (const query of [{ limit: 101 }, { page: 0 }, { order: 'up' }, { sortBy: 'history' },
    { 'service[$ne]': 'x' }, { status: 'Other' }, { assignedTo: 'x' }, { search: ['a', 'b'] }]) {
    await list(query).expect(400);
  }
});

it('enforces admin-only soft deletion and excludes deleted incidents from normal reads and writes', async () => {
  const item = await report();
  await api(alice, 'delete', path(item)).expect(403);
  await api(admin, 'delete', path(item)).expect(200);
  await api(admin, 'get', path(item)).expect(404);
  await api(admin, 'get', path(item) + '/activity').expect(404);
  await comment(alice, item, 'note').expect(404);
  expect((await list()).body.pagination.total).toBe(0);
  const stored = await Incident.findById(item._id).select('+history');
  expect(stored.deletedAt).toBeInstanceOf(Date);
  expect(stored.history.at(-1).type).toBe('deleted');
});

it('keeps cross-origin writes out of the workspace', async () => {
  const item = await report();
  await admin.agent.delete('/api' + path(item)).set('Origin', 'https://example.org').expect(403);
  await admin.agent.patch('/api' + path(item)).send({ severity: 'P1' }).expect(403);
  expect(await timeline(item)).toHaveLength(1);
});

it('does not reuse an incident number after soft deletion', async () => {
  const item = await report();
  await api(admin, 'delete', path(item)).expect(200);
  const next = await report();
  expect(Number(next.incidentId.slice(4))).toBe(Number(item.incidentId.slice(4)) + 1);
});

it('rejects linking a deactivated service during editing', async () => {
  const item = await report();
  const other = (await api(admin, 'post', '/services', { name: 'Search API' })).body.data;
  await api(admin, 'patch', '/services/' + other._id, { isActive: false }).expect(200);
  await patch(alice, item, { service: other._id }).expect(400);
  expect((await api(alice, 'get', path(item))).body.data.service._id).toBe(service._id);
});

it('blocks the seed command without confirmation', async () => {
  expect(() => execFileSync(process.execPath, ['scripts/seed-services.js'], {
    env: { ...process.env, ...config, PORT: '5000', MONGODB_URI: mongo.getUri('incidentflow_workspace_test') },
    stdio: 'ignore',
  })).toThrow();
  expect(await Service.countDocuments()).toBe(1);
});

it('does not expose account fields in activity and list responses', async () => {
  const item = await report({ assignedTo: alice.id });
  const events = await timeline(item);
  const results = (await list()).body.data;
  expect(Object.keys(events[0].actor).sort()).toEqual(['_id', 'name']);
  expect(Object.keys(results[0].assignedTo).sort()).toEqual(['_id', 'name']);
  expect(results[0].history).toBeUndefined();
  expect(JSON.stringify([events, results])).not.toMatch(/"(password|email|lastLogin|token|role)":/);
});

const metrics = async () => (await api(alice, 'get', '/dashboard/summary').expect(200)).body.data;

it('protects the dashboard and returns 30 zero-filled UTC days for an empty workspace', async () => {
  await request(app).get('/api/dashboard/summary').expect(401);
  const summary = await metrics();
  expect(summary).toMatchObject({ total: 0, critical: 0, active: 0, resolved: 0, mttrMs: null });
  expect(summary.trends).toHaveLength(30);
  expect(summary.trends.every(row => !row.created && !row.resolved)).toBe(true);
  expect(summary.trends.at(-1).date).toBe(new Date().toISOString().slice(0, 10));
  expect(Date.parse(summary.trends.at(-1).date) - Date.parse(summary.trends[0].date)).toBe(29 * 86400000);
});

it('aggregates beyond a page and excludes deleted incidents from counts, lists and trends', async () => {
  const records = await Promise.all(Array.from({ length: 13 }, () => report({ severity: 'P1' })));
  await api(admin, 'delete', path(records[0])).expect(200);
  const item = await monitoring();
  await status(alice, item, 'Resolved', resolution).expect(200);
  const summary = await metrics();
  expect(summary).toMatchObject({ total: 13, active: 12, critical: 12, resolved: 1,
    severity: { P1: 12, P3: 1 }, status: { Open: 12, Resolved: 1 } });
  expect(summary.trends.reduce((n, row) => n + row.created, 0)).toBe(13);
  expect((await list({ status: 'Active' })).body.pagination.total).toBe(12);
  expect((await api(alice, 'get', '/services')).body.data[0].activeIncidents).toBe(12);
});

it('removes reopened incidents from resolution trends and MTTR', async () => {
  const item = await monitoring();
  const closed = (await status(alice, item, 'Resolved', resolution)).body.data;
  const before = await metrics();
  expect(before.mttrMs).toBe(closed.resolutionDurationMs);
  expect(before.trends.reduce((n, row) => n + row.resolved, 0)).toBe(1);
  await status(admin, item, 'Investigating', { reason: 'Returned' }).expect(200);
  const after = await metrics();
  expect(after).toMatchObject({ active: 1, resolved: 0, mttrMs: null });
  expect(after.trends.every(row => !row.resolved)).toBe(true);
});

it('averages valid durations only and keeps old records out of the 30-day trend', async () => {
  for (const minutes of [10, 30, -10]) {
    const item = await report();
    const createdAt = new Date(Date.now() - 40 * 86400000);
    const resolvedAt = new Date(createdAt.getTime() + minutes * 60000);
    await Incident.collection.updateOne({ _id: new mongoose.Types.ObjectId(item._id) },
      { $set: { createdAt, resolvedAt, status: 'Resolved' } });
  }
  const summary = await metrics();
  expect(summary.mttrMs).toBe(20 * 60000);
  expect(summary.trends.every(day => day.created === 0 && day.resolved === 0)).toBe(true);
});
