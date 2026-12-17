import { randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import { validateEnv } from '../src/config/env.js';

const valid = {
  NODE_ENV: 'test',
  PORT: '5000',
  CLIENT_URL: 'http://localhost:5173',
  MONGODB_URI: 'mongodb://127.0.0.1/validation_only',
  JWT_SECRET: randomUUID(),
};

it('parses numeric settings and supplies the optional cost default', () => {
  expect(validateEnv(valid).PORT).toBe(5000);
  expect(validateEnv(valid).BCRYPT_SALT_ROUNDS).toBe(12);
});

it.each([
  ['PORT', '65536'],
  ['CLIENT_URL', 'https://example.com/path'],
  ['NODE_ENV', 'unknown'],
  ['MONGODB_URI', 'mongodb://'],
  ['JWT_SECRET', '  '],
  ['JWT_SECRET', 'a'.repeat(64)],
  ['BCRYPT_SALT_ROUNDS', '9'],
  ['BCRYPT_SALT_ROUNDS', '0'],
])('rejects invalid %s without printing input', (key, value) => {
  expect(() => validateEnv({ ...valid, [key]: value }))
    .toThrow(new Error(`Missing or invalid server configuration: ${key}. Check server/.env.`));
});

it('reports missing variables together', () => {
  expect(() => validateEnv({})).toThrow(/PORT.*CLIENT_URL.*MONGODB_URI.*JWT_SECRET/);
});
