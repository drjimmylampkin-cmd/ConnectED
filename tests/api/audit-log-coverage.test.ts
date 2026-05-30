/**
 * Regression test: routes that audit-log today must continue to do so.
 *
 * This is a static-source scan, not a runtime check. It pins the
 * current audit-coverage surface so a future commit can't silently
 * remove a `writeAuditLog(...)` call from one of these high-value
 * paths. New mutation routes should be added to this list when they
 * start auditing — that's a deliberate design decision rather than an
 * accidental drop.
 *
 * The lib helper is `lib/audit/index.ts::writeAuditLog`. It accepts a
 * nullable schoolId (cross-tenant super-admin reads), an actorId, a
 * targetId, a resource/action label, a JSON diff, and the request for
 * IP/UA extraction.
 */

import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');

const ROUTES_THAT_MUST_AUDIT: ReadonlyArray<string> = [
  // AI risk computation — FERPA-relevant access to student risk data.
  'app/api/ai/risk/route.ts',
  // Course mutations — update/archive write a diff'd audit record.
  'app/api/courses/[id]/route.ts',
  // Integrity / plagiarism — student-visible decisions.
  'app/api/plagiarism/check/route.ts',
  // Grading — final-grade decisions and submission-return actions.
  'app/api/grading/submissions/[submissionId]/route.ts',
  'app/api/grading/submissions/[submissionId]/return/route.ts',
  // Dashboard reads that surface student PII — log the access.
  'app/api/dashboard/student/route.ts',
  'app/api/dashboard/parent/route.ts',
  'app/api/dashboard/mtss/route.ts',
  'app/api/dashboard/equity/route.ts',
  'app/api/dashboard/early-warning/route.ts',
  'app/api/dashboard/district/route.ts',
];

const AUDIT_CALL = /writeAuditLog\s*\(/;

describe('high-value mutation/PII routes audit-log', () => {
  for (const relative of ROUTES_THAT_MUST_AUDIT) {
    it(`${relative} calls writeAuditLog`, () => {
      const full = path.join(ROOT, relative);
      expect(existsSync(full), `${relative} must exist`).toBe(true);
      const content = readFileSync(full, 'utf8');
      expect(content, `${relative} must reference writeAuditLog`).toMatch(AUDIT_CALL);
    });
  }

  it('writeAuditLog helper is the canonical audit-write surface', () => {
    const helper = readFileSync(path.join(ROOT, 'lib', 'audit', 'index.ts'), 'utf8');
    expect(helper).toMatch(/export\s+async\s+function\s+writeAuditLog/);
    expect(helper).toMatch(/db\.auditLog\.create/);
  });
});
