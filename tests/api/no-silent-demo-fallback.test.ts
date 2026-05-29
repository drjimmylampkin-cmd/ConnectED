/**
 * Production hardening: any API route that returns mock data via a
 * `getMock<Something>()` helper MUST also gate that return on
 * `NEXT_PUBLIC_DEMO_MODE === 'true'` (or use it as a guard somewhere in
 * the file). Otherwise the route would silently ship mock data to real
 * tenants in production.
 */

import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');
const API_DIR = path.join(ROOT, 'app', 'api');

// Routes that are explicitly demo-only by design — they already
// short-circuit when DEMO mode is off, so the scan can skip them.
const EXPLICIT_DEMO_ONLY_ROUTES = new Set<string>([
  path.join('app', 'api', 'mock-ai', 'route.ts'),
  path.join('app', 'api', 'auth', 'login', 'route.ts'),
]);

const GET_MOCK_CALL = /\bgetMock[A-Z][A-Za-z0-9_]*\s*\(/;
const DEMO_MODE_GUARD = /NEXT_PUBLIC_DEMO_MODE/;

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const s = statSync(full);
    if (s.isDirectory()) out.push(...walk(full));
    else if (entry.endsWith('.ts') || entry.endsWith('.tsx')) out.push(full);
  }
  return out;
}

describe('production routes do not silently serve mock data', () => {
  it('every getMock* call site is gated by NEXT_PUBLIC_DEMO_MODE', () => {
    const offenders: string[] = [];
    for (const file of walk(API_DIR)) {
      const relative = path.relative(ROOT, file);
      if (EXPLICIT_DEMO_ONLY_ROUTES.has(relative)) continue;
      const content = readFileSync(file, 'utf8');
      if (GET_MOCK_CALL.test(content) && !DEMO_MODE_GUARD.test(content)) {
        offenders.push(relative);
      }
    }
    expect(offenders).toEqual([]);
  });
});
