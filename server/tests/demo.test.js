import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import User from '../src/models/User.js';
import Service from '../src/models/Service.js';
import Incident from '../src/models/Incident.js';

const secret = () => randomBytes(32).toString('hex');
const config = {
  NODE_ENV: 'test', PORT: '5000', CLIENT_URL: 'http://localhost:5173',
  JWT_SECRET: secret(), BCRYPT_SALT_ROUNDS: '10',
  DEMO_ADMIN_PASSWORD: secret(), DEMO_MEMBER_PASSWORD: secret(),
};
const app = createApp(config);
let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  config.MONGODB_URI = mongo.getUri('incidentflow_demo');
  await connectDatabase(config.MONGODB_URI);
});

afterAll(async () => {
  await disconnectDatabase();
  await mongo?.stop();
});

function seed(overrides = {}) {
  return spawnSync(process.execPath, ['scripts/seed-demo.js'], {
    env: { ...process.env, ...config, ...overrides }, stdio: 'ignore', timeout: 15000,
  }).status;
}

it('rejects production, other database names and missing credentials', () => {
  expect(seed({ NODE_ENV: 'production' })).toBe(1);
  expect(seed({ MONGODB_URI: mongo.getUri('unrelated_test') })).toBe(1);
  expect(seed({ DEMO_MEMBER_PASSWORD: '' })).toBe(1);
}, 30000);

it('leaves unrelated records untouched and refuses to seed over them', async () => {
  const collection = mongoose.connection.db.collection('unrelated');
  const { insertedId } = await collection.insertOne({ label: 'preserve' });
  try {
    expect(seed()).toBe(1);
    expect(await collection.findOne({ _id: insertedId })).toMatchObject({ label: 'preserve' });
    expect(await User.countDocuments()).toBe(0);
  } finally {
    await collection.deleteOne({ _id: insertedId });
  }
}, 20000);

it('seeds once, preserves credentials, and produces consistent metrics and history', async () => {
  expect(seed()).toBe(0);
  expect(seed({ DEMO_ADMIN_PASSWORD: secret() })).toBe(0);
  expect(await User.countDocuments()).toBe(4);
  expect(await User.countDocuments({ role: 'admin' })).toBe(1);
  expect(await Service.countDocuments()).toBe(6);
  const records = await Incident.find().select('+history').sort({ createdAt: -1 });
  expect(records).toHaveLength(30);
  const resolved = records.filter(item => item.status === 'Resolved');
  for (const item of records) {
    expect(item.createdAt.getTime()).toBeGreaterThan(Date.now() - 30 * 86400000);
    expect(item.updatedAt.getTime()).toBeLessThanOrEqual(Date.now());
    expect(item.history[0].timestamp).toEqual(item.createdAt);
    expect(item.history.at(-1).timestamp).toEqual(item.updatedAt);
    expect(item.history.every((event, i) => !i || event.timestamp >= item.history[i - 1].timestamp)).toBe(true);
    if (item.status === 'Resolved') {
      expect(item.history.at(-1).type).toBe('resolved');
      expect(item.resolutionDurationMs).toBe(item.resolvedAt - item.createdAt);
      expect(item.rootCause && item.resolution).toBeTruthy();
    }
  }
  const agent = request.agent(app);
  await agent.post('/api/auth/login').set('Origin', config.CLIENT_URL)
    .send({ email: 'alex@example.org', password: config.DEMO_ADMIN_PASSWORD }).expect(200);
  const { body: { data } } = await agent.get('/api/dashboard/summary').expect(200);
  const active = records.filter(item => item.status !== 'Resolved');
  expect(data).toMatchObject({
    total: records.length, active: active.length, resolved: resolved.length,
    critical: active.filter(item => item.severity === 'P1').length,
    mttrMs: resolved.reduce((sum, row) => sum + row.resolutionDurationMs, 0) / resolved.length,
  });
  for (const key of ['status', 'severity']) {
    for (const [value, count] of Object.entries(data[key])) {
      expect(count).toBe(records.filter(row => row[key] === value).length);
    }
  }
  expect(data.trends.reduce((sum, day) => sum + day.created, 0)).toBe(30);
  for (const day of data.trends) {
    expect(day.created).toBe(records.filter(row => row.createdAt.toISOString().startsWith(day.date)).length);
    expect(day.resolved).toBe(resolved.filter(row => row.resolvedAt.toISOString().startsWith(day.date)).length);
  }
  const recent = await agent.get('/api/incidents?limit=5').expect(200);
  expect(recent.body.data.map(row => row.incidentId)).toEqual(records.slice(0, 5).map(row => row.incidentId));
  const created = await agent.post('/api/incidents').set('Origin', config.CLIENT_URL).send({
    title: 'New request', description: 'Check numbering after demo load.',
    service: records[0].service, environment: 'Staging',
  }).expect(201);
  expect(created.body.data.incidentId).toBe('INC-0031');
}, 40000);
