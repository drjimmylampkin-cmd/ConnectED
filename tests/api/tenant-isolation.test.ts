/**
 * Structural invariant: every sensitive school-scoped route file under
 * the API surfaces below MUST establish a tenant boundary before any DB
 * call by following one of three safe patterns:
 *
 *  1. `guardRoute(...)` with `requireSchool: true`
 *  2. `requireSessionSchoolId(session)` (throws when missing)
 *  3. an explicit `if (!session.schoolId)` early-return
 *
 * This is a static scan, not a runtime test — it pins the current safe
 * state so future routes can't silently regress by reading from `db.*`
 * without first proving the caller belongs to a tenant.
 */

import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');

const SCOPED_DIRS = [
  path.join('app', 'api', 'courses'),
  path.join('app', 'api', 'assignments'),
  path.join('app', 'api', 'intelligence'),
  path.join('app', 'api', 'ai'),
  path.join('app', 'api', 'integrity'),
];

// Routes that are legitimately exempt because their tenant boundary
// is established by a non-session identifier (e.g. a path UUID that
// is itself scoped in the DB query). Keep this list short and
// justified by a comment per entry.
const EXEMPT: ReadonlySet<string> = new Set<string>([
  // Currently empty — every route in the scoped dirs uses one of the
  // safe patterns. Future additions must include a justification.
]);

const SAFE_PATTERNS: RegExp[] = [
  /guardRoute\s*\(/,
  /requireSessionSchoolId\s*\(/,
  /if\s*\(\s*!\s*session\??\.schoolId\s*\)/,
];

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

describe('school-scoped API routes establish a tenant boundary', () => {
  it('every route under courses/assignments/intelligence/ai/integrity gates on schoolId', () => {
    const offenders: string[] = [];
    for (const rel of SCOPED_DIRS) {
      const full = path.join(ROOT, rel);
      for (const file of walk(full)) {
        const relFile = path.relative(ROOT, file);
        if (EXEMPT.has(relFile)) continue;
        const content = readFileSync(file, 'utf8');
        if (!SAFE_PATTERNS.some((re) => re.test(content))) {
          offenders.push(relFile);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('any guardRoute call in those directories requires the school context', () => {
    const offenders: string[] = [];
    for (const rel of SCOPED_DIRS) {
      const full = path.join(ROOT, rel);
      for (const file of walk(full)) {
        const content = readFileSync(file, 'utf8');
        if (!/guardRoute\s*\(/.test(content)) continue;
        // If the file uses guardRoute, it must opt into requireSchool.
        // The default is `true` in lib/api/route-guard.ts but pin the
        // explicit declaration to make the intent visible at the call
        // site.
        if (!/requireSchool\s*:\s*true/.test(content)) {
          offenders.push(path.relative(ROOT, file));
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
