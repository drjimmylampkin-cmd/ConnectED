import assert from 'node:assert/strict';
import { test } from 'vitest';
import { decodeTokenUnsafe, hashTokenId, signToken, verifyToken } from '../lib/auth/jwt';

process.env.JWT_SECRET = 'test-secret-with-at-least-thirty-two-characters';

test('signToken and verifyToken preserve tenant-scoped session claims', async () => {
  const token = await signToken({
    sub: '11111111-1111-1111-1111-111111111111',
    jti: '22222222-2222-2222-2222-222222222222',
    email: 'learner@example.edu',
    firstName: 'Learner',
    lastName: 'Example',
    roles: ['student'],
    permissions: [{ resource: 'course', action: 'read', scope: 'own' }],
    schoolId: '33333333-3333-3333-3333-333333333333',
  });

  const verified = await verifyToken(token);

  assert.equal(verified.sub, '11111111-1111-1111-1111-111111111111');
  assert.equal(verified.userId, verified.sub);
  assert.deepEqual(verified.roles, ['student']);
  assert.equal(verified.schoolId, '33333333-3333-3333-3333-333333333333');
});

test('hashTokenId returns a deterministic SHA-256 hex digest without storing raw jti', async () => {
  const first = await hashTokenId('refresh-jti');
  const second = await hashTokenId('refresh-jti');

  assert.equal(first, second);
  assert.match(first, /^[a-f0-9]{64}$/);
  assert.notEqual(first, 'refresh-jti');
});

test('decodeTokenUnsafe reads claims without verification for refresh diagnostics', async () => {
  const token = await signToken({
    sub: '44444444-4444-4444-4444-444444444444',
    jti: '55555555-5555-5555-5555-555555555555',
    email: 'teacher@example.edu',
    firstName: 'Teacher',
    lastName: 'Example',
    roles: ['teacher'],
    permissions: [],
    schoolId: null,
  });

  const decoded = decodeTokenUnsafe(token);

  assert.equal(decoded?.sub, '44444444-4444-4444-4444-444444444444');
  assert.equal(decoded?.email, 'teacher@example.edu');
});
