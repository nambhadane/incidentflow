import { expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

const app = createApp({ CLIENT_URL: 'http://localhost:5173', NODE_ENV: 'test' });

it('reports API health without database configuration', async () => {
  const response = await request(app).get('/api/health')
    .expect(200).expect('Content-Type', /json/);

  expect(response.body).toEqual({
    status: 'ok',
    message: 'IncidentFlow backend is running',
  });
});

it('returns JSON for unknown routes', async () => {
  await request(app).get('/api/missing').expect(404, { error: 'Route not found' });
});

it('keeps the API live while the database is disconnected', async () => {
  await request(app).get('/api/ready').expect(503, { status: 'unavailable' });
  await request(app).get('/api/health').expect(200);
});

it('reports database unavailability for auth but still clears sessions', async () => {
  await request(app).get('/api/auth/me').expect(503);
  await request(app).post('/api/auth/logout').set('Origin', 'http://localhost:5173').expect(200);
});

it('returns 503 on database-dependent workspace routes during an outage', async () => {
  for (const route of ['services', 'incidents', 'users', 'dashboard/summary']) {
    await request(app).get('/api/' + route).expect(503, { error: 'Database unavailable.' });
  }
  await request(app).get('/api/health').expect(200);
});
