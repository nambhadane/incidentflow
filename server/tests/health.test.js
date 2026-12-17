import { expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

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
