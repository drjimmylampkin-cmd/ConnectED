import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');
const service = readFileSync(path.join(ROOT, 'lib/domain/service.ts'), 'utf8');
const integrity = readFileSync(path.join(ROOT, 'lib/domain/tenant-integrity.ts'), 'utf8');

describe('domain tenant integrity guard', () => {
  it('runs tenant integrity validation before generic domain creates and updates', () => {
    expect(service).toMatch(/import \{ assertDomainWriteWithinTenant \} from '\.\/tenant-integrity'/);
    expect(service).toMatch(/const parsed = config\.createSchema\.parse\(body\) as Record<string, unknown>;\n\s*await assertDomainWriteWithinTenant\(config, session, parsed\);/);
    expect(service).toMatch(/delete parsed\.schoolId;\n\s*await assertDomainWriteWithinTenant\(config, session, parsed\);/);
  });

  it('checks high-risk foreign keys against the active school', () => {
    for (const expected of ['courseId', 'assignmentId', 'submissionId', 'threadId', 'integrationId', 'roleId']) {
      expect(integrity).toContain(expected);
    }
    expect(integrity).toMatch(/db\.course\.findFirst\(\{ where: \{ id: courseId, schoolId \}/);
    expect(integrity).toMatch(/db\.submission\.findFirst\(\{ where: \{ id: submissionId, assignment: \{ course: \{ schoolId \} \}/);
  });

  it('prevents direct schoolId spoofing on write payloads', () => {
    expect(integrity).toMatch(/explicitSchoolId && explicitSchoolId !== schoolId/);
    expect(integrity).toMatch(/request attempted to write a different schoolId/);
  });
});
