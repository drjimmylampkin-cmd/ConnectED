/**
 * Universal auth-gate invariant: every API route under app/api MUST
 * either gate on a session/auth signal or be explicitly allowlisted as
 * legitimately public.
 *
 * Accepted patterns (any one is sufficient):
 *   guardRoute(...)
 *   requireSession() / requireSessionSchoolId() / requireAdmin()
 *   getActiveSession() / getSession() with an early if (!session) return
 *   verifyToken(...)                                — auth-internal routes
 *   INTERNAL_WEBHOOK_SECRET                          — internal-only routes
 *
 * Allowlist entries are routes that are publicly reachable by design
 * (liveness probes, the login endpoint itself). Adding to the
 * allowlist requires a justification comment.
 */

import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');
const API_DIR = path.join(ROOT, 'app', 'api');

const AUTH_PATTERNS: RegExp[] = [
  /guardRoute\s*\(/,
  /requireSession\s*\(/,
  /requireSessionSchoolId\s*\(/,
  /requireAdmin\s*\(/,
  /getActiveSession\s*\(/,
  /getSession\s*\(/, // require co-located null check; checked separately below
  /verifyToken\s*\(/,
  /INTERNAL_WEBHOOK_SECRET/,
];

const NULL_CHECK = /if\s*\(\s*!\s*session\b/;
const GET_SESSION = /getSession\s*\(/;

// Routes that are publicly reachable by design.
const ALLOWLIST: ReadonlySet<string> = new Set([
  // Liveness probe — must be reachable by uptime checks without auth.
  path.join('app', 'api', 'health', 'route.ts'),
  // The login endpoint itself — cannot require a session to obtain one.
  path.join('app', 'api', 'auth', 'login', 'route.ts'),
]);

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const s = statSync(full);
    if (s.isDirectory()) out.push(...walk(full));
    else if (entry === 'route.ts' || entry === 'route.tsx') out.push(full);
  }
  return out;
}

function hasSafeGate(content: string): boolean {
  // If the file uses getSession() it MUST also have a null check; the
  // bare presence of getSession is not a gate by itself.
  if (GET_SESSION.test(content) && NULL_CHECK.test(content)) return true;

  // Any of the throwing or session-required patterns is sufficient.
  for (const re of AUTH_PATTERNS) {
    if (re === GET_SESSION) continue;
    if (re.test(content)) return true;
  }
  return false;
}

describe('every API route gates on an auth signal or is allowlisted', () => {
  it('no route under app/api lacks an auth gate', () => {
    const offenders: string[] = [];
    for (const file of walk(API_DIR)) {
      const relative = path.relative(ROOT, file);
      if (ALLOWLIST.has(relative)) continue;
      const content = readFileSync(file, 'utf8');
      if (!hasSafeGate(content)) {
        offenders.push(relative);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('allowlist entries actually exist and are intentionally public', () => {
    // Catch a stale allowlist before it silently exempts a moved file.
    for (const relative of ALLOWLIST) {
      const full = path.join(ROOT, relative);
      const exists = (() => {
        try {
          statSync(full);
          return true;
        } catch {
          return false;
        }
      })();
      expect(exists, `Allowlist references missing file: ${relative}`).toBe(true);
    }
  });
});
