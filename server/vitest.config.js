import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Tests supply their own settings and must never load server/.env.
  envDir: false,
  test: { hookTimeout: 600000 },
});
