import { afterAll, beforeAll, expect, it } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';

const app = createApp({ CLIENT_URL: 'http://localhost:5173', NODE_ENV: 'test' });
let mongo;

beforeAll(async () => {
  // Always use the process created here, never a URI from the environment.
  mongo = await MongoMemoryServer.create({ instance: { ip: '127.0.0.1' } });
  await connectDatabase(mongo.getUri('incidentflow_test'));
});

afterAll(async () => {
  try {
    await disconnectDatabase();
  } finally {
    await mongo?.stop();
  }
});

it('connects to the disposable database and reports readiness', async () => {
  expect(mongoose.connection.name).toBe('incidentflow_test');
  expect(mongoose.connection.readyState).toBe(1);
  await request(app).get('/api/ready').expect('Cache-Control', 'no-store')
    .expect(200, { status: 'ready' });
});

it('creates, reads, updates and deletes a test document', async () => {
  const Probe = mongoose.model('Probe', new mongoose.Schema({ value: String }));
  const record = await Probe.create({ value: 'initial' });
  const filter = { _id: record._id };
  expect((await Probe.findOne(filter)).value).toBe('initial');
  const update = await Probe.updateOne(filter, { value: 'updated' });
  expect(update.modifiedCount).toBe(1);
  expect((await Probe.findOne(filter)).value).toBe('updated');
  expect((await Probe.deleteOne(filter)).deletedCount).toBe(1);
  expect(await Probe.findOne(filter)).toBeNull();
});
