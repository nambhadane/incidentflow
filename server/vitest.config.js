import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Tests supply their own settings and must never load server/.env.
  envDir: false,
  // Database suites each launch MongoDB and some also start CLI processes.
  test: { hookTimeout: 600000, maxWorkers: 2 },
});
