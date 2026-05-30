import { defineConfig, configDefaults } from 'vitest/config';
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
    // Root-level `tests/*.test.ts` files are the integration suite and use the
    // Node test runner (`node:test`), not Vitest. They are run by
    // `npm run test:integration`; Vitest would collect them as zero-test files
    // and fail the unit run, so exclude them here. Vitest unit specs live in
    // subdirectories (tests/<area>/*.test.ts).
    exclude: [...configDefaults.exclude, 'tests/*.test.ts'],
    // Tests should never reach a real DB or Redis. Modules that import
    // the Prisma client are guarded so the import doesn't fail when
    // @prisma/client is not generated.
    pool: 'forks',
    poolOptions: { forks: { singleFork: true } },
  },
});
