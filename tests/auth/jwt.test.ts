import { describe, it, expect, beforeAll } from 'vitest';
import { signToken, verifyToken, hashTokenId } from '@/lib/auth/jwt';
import type { SessionPayload } from '@/types/auth';

const TEST_SECRET = 'a'.repeat(64);

beforeAll(() => {
  process.env.JWT_SECRET = TEST_SECRET;
});

function payload(over: Partial<SessionPayload> = {}): Omit<SessionPayload, 'iat' | 'exp'> {
  return {
    sub:         '00000000-0000-0000-0000-000000000001',
    userId:      '00000000-0000-0000-0000-000000000001',
    jti:         '00000000-0000-0000-0000-0000000000aa',
    email:       'student@example.com',
    firstName:   'Pat',
    lastName:    'Lee',
    roles:       ['student'],
    permissions: [],
    schoolId:    '00000000-0000-0000-0000-000000000099',
    ...over,
  };
}

describe('jwt', () => {
  it('round-trips sign + verify', async () => {
    const token = await signToken(payload(), 60);
    const decoded = await verifyToken(token);
    expect(decoded.sub).toBe(payload().sub);
    expect(decoded.email).toBe('student@example.com');
    expect(decoded.exp).toBeGreaterThan(Math.floor(Date.now() / 1000));
  });

  it('rejects expired tokens', async () => {
    const token = await signToken(payload(), -10); // already expired
    await expect(verifyToken(token)).rejects.toThrow();
  });

  it('rejects malformed tokens', async () => {
    await expect(verifyToken('not.a.token')).rejects.toThrow();
    await expect(verifyToken('a.b')).rejects.toThrow();
    await expect(verifyToken('')).rejects.toThrow();
  });

  it('rejects tokens signed with a different secret', async () => {
    const token = await signToken(payload(), 60);
    process.env.JWT_SECRET = 'b'.repeat(64);
    await expect(verifyToken(token)).rejects.toThrow();
    process.env.JWT_SECRET = TEST_SECRET;
  });

  it('hashTokenId is deterministic and hex-encoded', async () => {
    const a = await hashTokenId('abc');
    const b = await hashTokenId('abc');
    const c = await hashTokenId('abd');
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toMatch(/^[0-9a-f]+$/);
  });
});
