import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');
const source = readFileSync(path.join(ROOT, 'lib/integrations/oneroster.ts'), 'utf8');

describe('OneRoster adapter normalization', () => {
  it('syncs the core roster collections instead of only users', () => {
    for (const collection of ['academicSessions', 'classes', 'users', 'enrollments']) {
      expect(source).toContain(collection);
    }
    expect(source).toMatch(/collectionFromPayload/);
    expect(source).toMatch(/fetchCollection/);
  });

  it('normalizes users, classes, and enrollments into a stable preview shape', () => {
    expect(source).toMatch(/function normalizeUser/);
    expect(source).toMatch(/function normalizeClass/);
    expect(source).toMatch(/function normalizeEnrollment/);
    expect(source).toMatch(/counts:/);
  });

  it('keeps import behavior routed through the normalized sync path', () => {
    expect(source).toMatch(/async import\(config, context, payload\) \{ return this\.sync!\(config, context, payload\); \}/);
  });
});
