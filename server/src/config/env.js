import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  PORT: z.coerce.number().int().min(1).max(65535),
  CLIENT_URL: z.string().refine(value => {
    if (!URL.canParse(value)) return false;
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && url.origin === value;
  }),
  MONGODB_URI: z.string().trim().regex(/^mongodb(?:\+srv)?:\/\/[^/\s?#]+(?:[/?][^\s]*)?$/),
  JWT_SECRET: z.string().trim().min(32).refine(value => new Set(value).size >= 10),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
});

export function validateEnv(values) {
  const result = schema.safeParse(values);
  if (!result.success) {
    const fields = [...new Set(result.error.issues.map(issue => issue.path[0]))];
    throw new Error(`Missing or invalid server configuration: ${fields.join(', ')}. Check server/.env.`);
  }
  return result.data;
}

export function loadEnv() {
  const path = fileURLToPath(new URL('../../.env', import.meta.url));
  if (process.env.NODE_ENV !== 'test') dotenv.config({ path });
  return validateEnv(process.env);
}
