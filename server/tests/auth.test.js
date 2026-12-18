import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import express from 'express';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { protect, authorize } from '../src/middleware/authMiddleware.js';
import { cookieName } from '../src/utils/token.js';

const origin = 'http://localhost:5173';
const config = {
  NODE_ENV: 'test', CLIENT_URL: origin, JWT_SECRET: randomBytes(32).toString('hex'),
  BCRYPT_SALT_ROUNDS: 10,
};
const password = randomBytes(16).toString('hex');
const credentials = { email: 'member@example.org', password };
const account = { name: 'Test Member', ...credentials };
let app;
let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create({ instance: { ip: '127.0.0.1' } });
  await connectDatabase(mongo.getUri('incidentflow_auth_test'));
  await User.init();
});

beforeEach(async () => {
  await User.deleteMany({});
  app = createApp(config);
});

afterAll(async () => {
  try {
    await disconnectDatabase();
  } finally {
    await mongo?.stop();
  }
});

function post(route, data, client = request(app)) {
  return client.post('/api/auth/' + route).set('Origin', origin).send(data);
}

async function session() {
  const agent = request.agent(app);
  await post('register', account, agent).expect(201);
  return agent;
}

it('registers a normalized member and issues an HTTP-only session', async () => {
  const response = await post('register', { ...account, email: ' MEMBER@example.org ', name: ' Test Member ' }).expect(201);
  expect(response.body.user).toMatchObject({ name: account.name, role: 'member', email: account.email });
  const cookie = response.headers['set-cookie'][0];
  for (const flag of ['HttpOnly', 'SameSite=Lax', 'Max-Age=28800', 'Path=/']) {
    expect(cookie.includes(flag)).toBe(true);
  }
  expect(response.headers['access-control-allow-credentials']).toBe('true');
  expect(response.headers['access-control-allow-origin']).toBe(origin);
});

it('sets Secure in production', async () => {
  app = createApp({ ...config, NODE_ENV: 'production' });
  const response = await post('register', account).expect(201);
  expect(response.headers['set-cookie'][0].includes('Secure')).toBe(true);
});

it('hashes once and hides the password by default', async () => {
  await session();
  expect((await User.findOne()).password).toBeUndefined();
  const user = await User.findOne().select('+password');
  const hash = user.password;
  expect(await bcrypt.compare(password, hash)).toBe(true);
  user.name = 'Renamed Member';
  await user.save();
  expect(user.password === hash).toBe(true);
  expect(user.toJSON()).not.toHaveProperty('password');
});

it('never returns a password, hash or token in JSON', async () => {
  const agent = request.agent(app);
  const responses = [
    await post('register', account, agent),
    await post('login', credentials, agent),
    await agent.get('/api/auth/me'),
  ];
  for (const response of responses) {
    expect(Object.keys(response.body)).toEqual(['user']);
    expect(Object.keys(response.body.user).sort()).toEqual(['createdAt', 'email', 'id', 'lastLogin', 'name', 'role']);
  }
});

it.each([credentials.email, credentials.email.toUpperCase()])('rejects duplicate %s', async email => {
  await session();
  await post('register', { ...account, email }).expect(409);
});

it('enforces uniqueness during simultaneous registrations', async () => {
  const results = await Promise.all([post('register', account), post('register', account)]);
  expect(results.map(r => r.status).sort()).toEqual([201, 409]);
  expect(await User.countDocuments()).toBe(1);
});

it.each([
  ['missing fields', {}],
  ['invalid email', { ...account, email: 'invalid' }],
  ['short name', { ...account, name: ' X ' }],
  ['long name', { ...account, name: 'x'.repeat(61) }],
  ['short password', { ...account, password: 'short' }],
  ['short Unicode password', { ...account, password: String.fromCodePoint(0x1f680).repeat(4) }],
  ['blank password', { ...account, password: ' '.repeat(8) }],
  ['over 72 UTF-8 bytes', { ...account, password: 'é'.repeat(37) }],
  ['admin assignment', { ...account, role: 'admin' }],
  ['activation change', { ...account, isActive: false }],
])('rejects %s', async (_label, input) => {
  await post('register', input).expect(400);
  expect(await User.countDocuments()).toBe(0);
});

it('accepts exactly 72 UTF-8 bytes', async () => {
  await post('register', { ...account, password: 'é'.repeat(36) }).expect(201);
});

it('logs in, updates lastLogin and restores a profile', async () => {
  await session();
  const agent = request.agent(app);
  const result = await post('login', { ...credentials, email: account.email.toUpperCase() }, agent).expect(200);
  expect(result.body.user.lastLogin).toBe((await User.findOne()).lastLogin.toISOString());
  await agent.get('/api/auth/me').expect(200, result.body);
});

it('rejects unknown accounts and incorrect passwords identically', async () => {
  await session();
  const wrong = await post('login', { ...credentials, password: password + 'x' }).expect(401);
  await post('login', { ...credentials, email: 'unknown@example.org' }).expect(401, wrong.body);
});

it('rejects inactive accounts during login and session restoration', async () => {
  const agent = await session();
  await User.updateOne({}, { isActive: false });
  await post('login', credentials).expect(401, { error: 'Invalid email or password.' });
  await agent.get('/api/auth/me').expect(401);
});

it('rejects deleted accounts', async () => {
  const agent = await session();
  await User.deleteOne({});
  await agent.get('/api/auth/me').expect(401);
});

it('rejects missing and malformed cookies', async () => {
  await request(app).get('/api/auth/me').expect(401);
  await request(app).get('/api/auth/me').set('Cookie', cookieName + '=invalid').expect(401);
});

it.each([['HS256', -1], ['HS384', 60]])('rejects disallowed session %s / %i', async (algorithm, expiresIn) => {
  await session();
  const subject = (await User.findOne()).id;
  const token = jwt.sign({}, config.JWT_SECRET, { algorithm, subject, expiresIn });
  await request(app).get('/api/auth/me').set('Cookie', cookieName + '=' + token).expect(401);
});

it('clears the cookie and accepts repeated logout', async () => {
  const agent = await session();
  const result = await post('logout', {}, agent).expect(200);
  expect(result.headers['set-cookie'][0].includes('Expires=Thu, 01 Jan 1970')).toBe(true);
  await agent.get('/api/auth/me').expect(401);
  await post('logout', {}, agent).expect(200);
});

it('checks the latest database role after local CLI promotion', async () => {
  // Mount a test-only protected resource without adding a production admin API.
  const api = app;
  app = express();
  app.locals.config = config;
  app.get('/admin-check', cookieParser(), protect, authorize('admin'), (_req, res) => res.sendStatus(204));
  app.use(api);
  const agent = await session();
  await agent.get('/admin-check').expect(403);
  execFileSync(process.execPath, ['scripts/promote-admin.js', account.email, '--confirm'], {
    env: { ...process.env, ...config, PORT: '5000', MONGODB_URI: mongo.getUri('incidentflow_auth_test') },
    stdio: 'ignore',
    timeout: 15000,
  });
  await agent.get('/admin-check').expect(204);
  expect((await agent.get('/api/auth/me')).body.user.role).toBe('admin');
}, 20000);

it('rejects cross-origin requests and missing write origins', async () => {
  await request(app).post('/api/auth/register').set('Origin', 'https://example.org').send(account).expect(403);
  await request(app).post('/api/auth/logout').expect(403);
  await request(app).options('/api/auth/login').set('Origin', 'null').expect(403);
});

it('limits repeated authentication attempts', async () => {
  for (let n = 0; n < 15; n++) await post('login', {}).expect(400);
  await post('login', {}).expect(429);
});
