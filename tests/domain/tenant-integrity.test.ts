import { describe, expect, it, vi, beforeEach } from 'vitest';
import { assertDomainWriteWithinTenant, TenantIntegrityError } from '@/lib/domain/tenant-integrity';
import { domainConfigs } from '@/lib/domain/config';
import type { SessionPayload } from '@/types/auth';

vi.mock('@/lib/db', () => ({
  db: {
    course: { findFirst: vi.fn() },
    department: { findFirst: vi.fn() },
    academicTerm: { findFirst: vi.fn() },
    assignment: { findFirst: vi.fn() },
    courseUnit: { findFirst: vi.fn() },
    contentItem: { findFirst: vi.fn() },
    submission: { findFirst: vi.fn() },
    videoSession: { findFirst: vi.fn() },
    discussionThread: { findFirst: vi.fn() },
    messageThread: { findFirst: vi.fn() },
    discussionReply: { findFirst: vi.fn() },
    writingTemplate: { findFirst: vi.fn() },
    integration: { findFirst: vi.fn() },
    role: { findFirst: vi.fn() },
    schoolUser: { findFirst: vi.fn() },
    user: { findFirst: vi.fn() },
  },
}));

const SCHOOL_ID = '00000000-0000-0000-0000-000000000099';
const OTHER_SCHOOL_ID = '00000000-0000-0000-0000-000000000088';
const COURSE_ID = '00000000-0000-0000-0000-000000000001';
const USER_ID = '00000000-0000-0000-0000-000000000002';

function session(overrides: Partial<SessionPayload> = {}): SessionPayload {
  return {
    sub: USER_ID,
    userId: USER_ID,
    jti: '00000000-0000-0000-0000-000000000003',
    email: 'teacher@example.com',
    firstName: 'T',
    lastName: 'User',
    roles: ['teacher'],
    permissions: [{ resource: 'course', action: 'write', scope: 'school' }],
    schoolId: SCHOOL_ID,
    iat: 1,
    exp: 9999999999,
    ...overrides,
  };
}

describe('assertDomainWriteWithinTenant', () => {
  beforeEach(async () => {
    const { db } = await import('@/lib/db');
    vi.mocked(db.course.findFirst).mockResolvedValue({ id: COURSE_ID });
    vi.mocked(db.schoolUser.findFirst).mockResolvedValue({ id: 'membership' });
  });

  it('rejects explicit cross-school schoolId writes', async () => {
    await expect(
      assertDomainWriteWithinTenant(domainConfigs.courses, session(), { schoolId: OTHER_SCHOOL_ID }),
    ).rejects.toBeInstanceOf(TenantIntegrityError);
  });

  it('allows a course FK inside the active school', async () => {
    await expect(
      assertDomainWriteWithinTenant(domainConfigs.assignments, session(), { courseId: COURSE_ID }),
    ).resolves.toBeUndefined();
  });

  it('rejects a course FK outside the active school', async () => {
    const { db } = await import('@/lib/db');
    vi.mocked(db.course.findFirst).mockResolvedValue(null);

    await expect(
      assertDomainWriteWithinTenant(domainConfigs.assignments, session(), { courseId: COURSE_ID }),
    ).rejects.toBeInstanceOf(TenantIntegrityError);
  });

  it('allows user FK that belongs to the active school', async () => {
    await expect(
      assertDomainWriteWithinTenant(domainConfigs.grades, session(), { studentId: USER_ID }),
    ).resolves.toBeUndefined();
  });

  it('rejects user FK outside the active school', async () => {
    const { db } = await import('@/lib/db');
    vi.mocked(db.schoolUser.findFirst).mockResolvedValue(null);

    await expect(
      assertDomainWriteWithinTenant(domainConfigs.grades, session(), { studentId: USER_ID }),
    ).rejects.toBeInstanceOf(TenantIntegrityError);
  });

  it('skips tenant check for schools resource without school context', async () => {
    await expect(
      assertDomainWriteWithinTenant(domainConfigs.schools, session({ schoolId: null }), { name: 'Test' }),
    ).resolves.toBeUndefined();
  });

  it('throws when school context is missing for non-exempt resource', async () => {
    await expect(
      assertDomainWriteWithinTenant(domainConfigs.courses, session({ schoolId: null }), { title: 'Test' }),
    ).rejects.toBeInstanceOf(TenantIntegrityError);
  });
  it('permits adding an existing active user to schoolUsers without a prior membership', async () => {
    const { db } = await import('@/lib/db');
    vi.mocked(db.schoolUser.findFirst).mockResolvedValue(null);
    vi.mocked(db.user.findFirst).mockResolvedValue({ id: USER_ID });
    await expect(
      assertDomainWriteWithinTenant(domainConfigs.schoolUsers, session(), { userId: USER_ID }),
    ).resolves.toBeUndefined();
  });

  it('rejects schoolUsers membership creation when the target user does not exist', async () => {
    const { db } = await import('@/lib/db');
    vi.mocked(db.schoolUser.findFirst).mockResolvedValue(null);
    vi.mocked(db.user.findFirst).mockResolvedValue(null);
    await expect(
      assertDomainWriteWithinTenant(domainConfigs.schoolUsers, session(), { userId: USER_ID }),
    ).rejects.toBeInstanceOf(TenantIntegrityError);
  });

});
