import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // Tests should never reach a real DB or Redis. Modules that import
    // the Prisma client are guarded so the import doesn't fail when
    // @prisma/client is not generated.
    pool: 'forks',
    poolOptions: { forks: { singleFork: true } },
  },
});
