import assert from 'node:assert/strict';
import { test } from 'vitest';
import { getDomainConfig } from '../lib/domain/config';
import { andWhere, computeRoleAccessWhere, tenantWhere } from '../lib/domain/service';
import type { SessionPayload } from '../types/auth';

const base = {
  jti: 'jti',
  email: 'user@example.edu',
  firstName: 'User',
  lastName: 'Example',
  iat: 1,
  exp: 9999999999,
};

function session(overrides: Partial<SessionPayload>): SessionPayload {
  return {
    ...base,
    sub: overrides.sub ?? 'user-1',
    userId: overrides.userId ?? overrides.sub ?? 'user-1',
    roles: overrides.roles ?? ['student'],
    permissions: overrides.permissions ?? [],
    schoolId: overrides.schoolId ?? 'school-a',
  } as SessionPayload;
}

test('tenantWhere always scopes direct school-owned records to the active school', () => {
  const courses = getDomainConfig('courses');
  assert.ok(courses);

  assert.deepEqual(tenantWhere(courses, 'school-a'), { schoolId: 'school-a' });
  assert.deepEqual(andWhere(tenantWhere(courses, 'school-a'), { id: 'course-1' }), {
    AND: [{ schoolId: 'school-a' }, { id: 'course-1' }],
  });
});

test('tenantWhere scopes nested assignment records through course.schoolId', () => {
  const assignments = getDomainConfig('assignments');
  assert.ok(assignments);

  assert.deepEqual(tenantWhere(assignments, 'school-b'), { course: { schoolId: 'school-b' } });
});

test('students are constrained to their own student-scoped grade records', () => {
  const grades = getDomainConfig('grades');
  assert.ok(grades);

  const where = computeRoleAccessWhere(grades, session({ sub: 'student-1', roles: ['student'] }), 'read');
  assert.deepEqual(where, { studentId: 'student-1' });
});

test('parents are constrained to records for linked students only', () => {
  const grades = getDomainConfig('grades');
  assert.ok(grades);

  const where = computeRoleAccessWhere(
    grades,
    session({ sub: 'parent-1', roles: ['parent'] }),
    'read',
    ['student-1', 'student-2'],
  );
  assert.deepEqual(where, { studentId: { in: ['student-1', 'student-2'] } });
});

test('teachers with only own scoped access are constrained to their teacher field', () => {
  const videoSessions = getDomainConfig('videoSessions');
  assert.ok(videoSessions);

  const where = computeRoleAccessWhere(videoSessions, session({ sub: 'teacher-1', roles: ['teacher'] }), 'read');
  assert.deepEqual(where, { hostId: 'teacher-1' });
});

test('admins with school permission are not owner constrained beyond tenant scope', () => {
  const grades = getDomainConfig('grades');
  assert.ok(grades);

  const where = computeRoleAccessWhere(
    grades,
    session({
      sub: 'admin-1',
      roles: ['school_admin'],
      permissions: [{ resource: 'grade', action: 'read', scope: 'school' }],
    }),
    'read',
  );
  assert.deepEqual(where, {});
});
