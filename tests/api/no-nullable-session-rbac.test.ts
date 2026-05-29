/**
 * Safety invariant: any API route that calls `assertCan(session, ...)`
 * must first prove `session` is non-null. There are two safe patterns:
 *
 *  1. The route obtained `session` from `requireSession()` (which throws
 *     a 401-shaped AuthError when there is no session and therefore
 *     narrows the result to a non-null `SessionPayload`).
 *  2. The route obtained `session` from the nullable `getSession()` but
 *     immediately early-returns when `!session`.
 *
 * Routes that satisfy neither pattern would pass a possibly-null value
 * to `assertCan`, which is what the production-readiness checklist
 * calls out as a P0 blocker.
 *
 * This test is a static-source scan, not a runtime test. It pins the
 * current safe state so a future commit can't quietly regress.
 */

import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');
const API_DIR = path.join(ROOT, 'app', 'api');

const ASSERT_CAN_SESSION = /\bassertCan\s*\(\s*session\b/;
const REQUIRE_SESSION_IMPORT = /import\s*\{[^}]*\brequireSession\b[^}]*\}\s*from\s*['"]@\/lib\/auth\/session['"]/;
const EARLY_NULL_CHECK = /if\s*\(\s*!\s*session\s*\)/;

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

describe('assertCan is never called with a possibly-null session', () => {
  it('every API file that calls assertCan(session, ...) uses requireSession() or an early !session return', () => {
    const offenders: string[] = [];

    for (const file of walk(API_DIR)) {
      const content = readFileSync(file, 'utf8');
      if (!ASSERT_CAN_SESSION.test(content)) continue;

      const safeViaRequireSession = REQUIRE_SESSION_IMPORT.test(content);
      const safeViaEarlyReturn = EARLY_NULL_CHECK.test(content);

      if (!safeViaRequireSession && !safeViaEarlyReturn) {
        offenders.push(path.relative(ROOT, file));
      }
    }

    expect(offenders).toEqual([]);
  });
});
