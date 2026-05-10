import { describe, it, expect, beforeAll } from 'vitest';
import { cryptoMiddleware } from '@/lib/crypto/prisma-middleware';

beforeAll(() => {
  process.env.ENCRYPTION_KEY = 'aa'.repeat(32);
});

interface Params {
  model:  string;
  action: string;
  args:   Record<string, unknown>;
}

function captureNext() {
  let captured: Params | null = null;
  const next = async (p: Params) => {
    captured = p;
    return { id: 'x', ...((p.args as { data?: unknown })?.data as object ?? {}) };
  };
  return { next, get: () => captured };
}

describe('cryptoMiddleware', () => {
  it('passes through non-encrypted models untouched', async () => {
    const { next, get } = captureNext();
    await cryptoMiddleware(
      { model: 'Course', action: 'create', args: { data: { title: 'hi' } } },
      next,
    );
    expect(get()?.args).toEqual({ data: { title: 'hi' } });
  });

  it('encrypts User.mfaSecret on create before next()', async () => {
    const { next, get } = captureNext();
    await cryptoMiddleware(
      { model: 'User', action: 'create', args: { data: { email: 'a@b.c', mfaSecret: 'TOTP123' } } },
      next,
    );
    const data = (get()!.args.data as { mfaSecret: string });
    expect(data.mfaSecret).not.toBe('TOTP123');
    expect(data.mfaSecret).toMatch(/^v1:/);
  });

  it('does not re-encrypt already-encrypted (idempotent)', async () => {
    const { next, get } = captureNext();
    await cryptoMiddleware(
      { model: 'User', action: 'update', args: { data: { mfaSecret: 'v1:already:encrypted:bytes' } } },
      next,
    );
    expect((get()!.args.data as { mfaSecret: string }).mfaSecret).toBe('v1:already:encrypted:bytes');
  });

  it('decrypts mfaSecret on read result', async () => {
    // 1) encrypt at write
    const captureWrite = captureNext();
    await cryptoMiddleware(
      { model: 'User', action: 'create', args: { data: { email: 'a@b.c', mfaSecret: 'plain' } } },
      captureWrite.next,
    );
    const enc = (captureWrite.get()!.args.data as { mfaSecret: string }).mfaSecret;
    expect(enc).toMatch(/^v1:/);

    // 2) wire next() to return that ciphertext as a "DB read result"
    const next = async () => ({ id: '1', email: 'a@b.c', mfaSecret: enc });
    const result = await cryptoMiddleware({ model: 'User', action: 'findUnique', args: {} }, next);
    expect((result as { mfaSecret: string }).mfaSecret).toBe('plain');
  });

  it('encrypts every row in createMany', async () => {
    const { next, get } = captureNext();
    await cryptoMiddleware(
      {
        model:  'Webhook',
        action: 'createMany',
        args:   { data: [{ url: 'a', secret: 'one' }, { url: 'b', secret: 'two' }] },
      },
      next,
    );
    const rows = (get()!.args.data as Array<{ secret: string }>);
    expect(rows).toHaveLength(2);
    expect(rows[0].secret).toMatch(/^v1:/);
    expect(rows[1].secret).toMatch(/^v1:/);
    expect(rows[0].secret).not.toBe(rows[1].secret);
  });

  it('encrypts Integration.config as JSON', async () => {
    const { next, get } = captureNext();
    await cryptoMiddleware(
      { model: 'Integration', action: 'create', args: { data: { config: { token: 'xyz' } } } },
      next,
    );
    expect((get()!.args.data as { config: string }).config).toMatch(/^v1:/);
  });

  it('skips null/undefined values', async () => {
    const { next, get } = captureNext();
    await cryptoMiddleware(
      { model: 'User', action: 'create', args: { data: { email: 'a@b.c', mfaSecret: null } } },
      next,
    );
    expect((get()!.args.data as { mfaSecret: unknown }).mfaSecret).toBeNull();
  });
});
