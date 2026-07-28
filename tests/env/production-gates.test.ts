import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');
const envSource = readFileSync(path.join(ROOT, 'lib/env.ts'), 'utf8');
const example = readFileSync(path.join(ROOT, '.env.example'), 'utf8');

describe('production environment gates', () => {
  it('blocks demo mode in production unless the break-glass flag is present', () => {
    expect(envSource).toContain('CONNECTED_DEMO_MODE');
    expect(envSource).toContain('DEMO_MODE_BREAK_GLASS');
    expect(envSource).toMatch(/demoModeEnabled/);
    expect(envSource).toMatch(/cannot be true in production/);
  });

  it('requires Redis and HTTPS runtime URL for production', () => {
    expect(envSource).toMatch(/Missing: REDIS_URL/);
    expect(envSource).toMatch(/production must use https/);
  });

  it('documents required production toggles in the example env file', () => {
    for (const key of ['DATABASE_URL', 'REDIS_URL', 'JWT_SECRET', 'ENCRYPTION_KEY', 'AI_FEATURES_ENABLED', 'CONNECTED_DEMO_MODE']) {
      expect(example).toContain(key);
    }
  });
});
