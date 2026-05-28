import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');
const API_DIR = path.join(ROOT, 'app', 'api');

// Sentinel "demo" school UUID that some older routes used as a tenant
// fallback. Any production route that still falls back to this value
// risks silent cross-tenant data fusion.
const SENTINEL_UUID = '00000000-0000-0000-0000-000000000099';

// Pattern: `session.schoolId ?? '00000000-...'` style fallbacks.
// Allowed: `session.schoolId ?? ''` (empty string sentinel used only when
// the caller has already opted out of requireSchool) and
// `session.schoolId ?? undefined` (explicit pass-through).
const FALLBACK_PATTERN = /session\.schoolId\s*\?\?\s*['"]00000000-/;

// Routes legitimately allowed to reference the sentinel UUID — these are
// development-only demo seed paths, never production tenancy paths.
const ALLOWED_RELATIVE_PATHS = new Set<string>([
  path.join('app', 'api', 'auth', 'login', 'route.ts'),
]);

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      out.push(...walk(fullPath));
    } else if (entry.endsWith('.ts') || entry.endsWith('.tsx')) {
      out.push(fullPath);
    }
  }
  return out;
}

describe('API routes do not use hardcoded tenant fallbacks', () => {
  it('no production route falls back to the sentinel school UUID', () => {
    const offenders: string[] = [];
    for (const file of walk(API_DIR)) {
      const relative = path.relative(ROOT, file);
      if (ALLOWED_RELATIVE_PATHS.has(relative)) continue;
      const content = readFileSync(file, 'utf8');
      if (content.includes(SENTINEL_UUID) || FALLBACK_PATTERN.test(content)) {
        offenders.push(relative);
      }
    }
    expect(offenders).toEqual([]);
  });
});
