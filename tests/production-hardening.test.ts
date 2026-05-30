import { test } from 'vitest';
import assert from 'node:assert/strict';
import { validateCsrfOrigin } from '../lib/security/csrf';
import { rateLimit, resetInMemoryRateLimit } from '../lib/rate-limit';
import { signWebhookPayload, verifyWebhookSignature } from '../lib/webhooks/signature';
import { encrypt, decrypt, encryptJson, decryptJson, isEncryptedValue } from '../lib/crypto/encrypt';
import { can } from '../lib/rbac/check';
import { resolvePermissions } from '../lib/rbac/permissions';
import { computeRoleAccessWhere, teacherCourseAssignmentWhere, tenantWhere } from '../lib/domain/service';
import { domainConfigs } from '../lib/domain/config';
import { isAuthorizedForPath } from '../middleware/auth';
import { assertSameSchool, requireSchoolContext } from '../lib/tenant/resolve';
import type { SessionPayload, RoleName } from '../types/auth';

process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-secret-with-at-least-thirty-two-characters';
process.env.ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

type SessionOverrides = Partial<SessionPayload> & { roles?: RoleName[] };
function session(overrides: SessionOverrides = {}): SessionPayload {
  const roles = overrides.roles ?? ['student'];
  return {
    sub: overrides.sub ?? '00000000-0000-0000-0000-000000000001',
    userId: overrides.userId ?? overrides.sub ?? '00000000-0000-0000-0000-000000000001',
    jti: overrides.jti ?? 'jti',
    email: overrides.email ?? 'user@example.edu',
    firstName: overrides.firstName ?? 'User',
    lastName: overrides.lastName ?? 'Example',
    roles,
    permissions: overrides.permissions ?? resolvePermissions(roles),
    schoolId: Object.prototype.hasOwnProperty.call(overrides, 'schoolId') ? overrides.schoolId! : 'school-a',
    iat: overrides.iat ?? 1,
    exp: overrides.exp ?? 9999999999,
  };
}

test('Cross-school data access is blocked by tenant resolver and tenant filters', () => {
  assert.throws(() => assertSameSchool(session({ schoolId: 'school-a' }), { schoolId: 'school-b' }, 'grade'), /Cross-school access blocked/);
  assert.throws(() => requireSchoolContext(session({ schoolId: null }), 'grades'), /School context required/);
  assert.deepEqual(tenantWhere(domainConfigs.grades, 'school-a'), { schoolId: 'school-a' });
});

test('Parent can only access linked students', () => {
  const where = computeRoleAccessWhere(
    domainConfigs.grades,
    session({ sub: 'parent-1', roles: ['parent'] }),
    'read',
    ['student-1', 'student-2'],
  );
  assert.deepEqual(where, { studentId: { in: ['student-1', 'student-2'] } });
});

test('Teacher can only grade assigned courses', () => {
  assert.deepEqual(teacherCourseAssignmentWhere('teacher-1', 'course-1', 'school-a'), {
    teacherId: 'teacher-1',
    courseId: 'course-1',
    course: { schoolId: 'school-a' },
  });
  const where = computeRoleAccessWhere(domainConfigs.grades, session({ sub: 'teacher-1', roles: ['teacher'] }), 'write');
  assert.deepEqual(where, { scorerId: 'teacher-1' });
});

test('Student cannot view teacher/admin routes', () => {
  assert.equal(isAuthorizedForPath('/teacher', ['student']), false);
  assert.equal(isAuthorizedForPath('/admin', ['student']), false);
  assert.equal(isAuthorizedForPath('/student', ['student']), true);
});

test('Admin cannot bypass global role checks unless explicitly assigned', () => {
  assert.equal(can(session({ roles: ['school_admin'] }), 'user', 'read', 'global'), false);
  assert.equal(can(session({ roles: ['super_admin'], permissions: [] }), 'user', 'read', 'global'), false);
  assert.equal(can(session({ roles: ['super_admin'] }), 'user', 'read', 'global'), true);
});

test('CSRF blocks invalid mutating requests', () => {
  const result = validateCsrfOrigin({
    method: 'POST',
    pathname: '/api/domain/grades',
    origin: 'https://evil.example',
    requestOrigin: 'https://connected.example',
    configuredAppUrl: 'https://connected.example',
  });
  assert.deepEqual(result, { ok: false, reason: 'CSRF check failed' });
  assert.deepEqual(validateCsrfOrigin({ method: 'GET', pathname: '/api/domain/grades', origin: 'https://evil.example', requestOrigin: 'https://connected.example' }), { ok: true });
});

test('Rate limiter blocks abuse', async () => {
  resetInMemoryRateLimit();
  const key = `abuse-${Date.now()}`;
  assert.equal((await rateLimit('test', key, { limit: 2, windowSec: 60 })).allowed, true);
  assert.equal((await rateLimit('test', key, { limit: 2, windowSec: 60 })).allowed, true);
  const blocked = await rateLimit('test', key, { limit: 2, windowSec: 60 });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
});

test('Webhook signatures verify', async () => {
  const body = JSON.stringify({ event: 'submission.graded', payload: { id: 'sub-1' } });
  const signature = await signWebhookPayload('webhook-secret', body);
  assert.equal(await verifyWebhookSignature('webhook-secret', body, signature), true);
  assert.equal(await verifyWebhookSignature('webhook-secret', body + 'tampered', signature), false);
});

test('Encrypted fields are not stored as plaintext', async () => {
  const ciphertext = await encrypt('totp-secret');
  assert.equal(isEncryptedValue(ciphertext), true);
  assert.notEqual(ciphertext, 'totp-secret');
  assert.equal(await decrypt(ciphertext), 'totp-secret');

  const encryptedConfig = await encryptJson({ apiKey: 'secret-api-key' });
  assert.equal(encryptedConfig.includes('secret-api-key'), false);
  assert.deepEqual(await decryptJson(encryptedConfig), { apiKey: 'secret-api-key' });
});
