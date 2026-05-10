import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { encrypt, decrypt, encryptJson, decryptJson } from '@/lib/crypto/encrypt';

const KEY_A = '11'.repeat(32); // 64 hex chars
const KEY_B = '22'.repeat(32);

beforeAll(() => {
  process.env.ENCRYPTION_KEY = KEY_A;
  delete process.env.ENCRYPTION_KEY_PREVIOUS;
});

afterEach(() => {
  process.env.ENCRYPTION_KEY = KEY_A;
  delete process.env.ENCRYPTION_KEY_PREVIOUS;
});

describe('crypto.encrypt', () => {
  it('round-trips a plaintext string', async () => {
    const ciphertext = await encrypt('hello world');
    expect(ciphertext).toMatch(/^v1:/);
    const recovered = await decrypt(ciphertext);
    expect(recovered).toBe('hello world');
  });

  it('produces different ciphertexts for the same plaintext (random IV)', async () => {
    const a = await encrypt('hello');
    const b = await encrypt('hello');
    expect(a).not.toBe(b);
    expect(await decrypt(a)).toBe('hello');
    expect(await decrypt(b)).toBe('hello');
  });

  it('rejects malformed ciphertext', async () => {
    await expect(decrypt('not-ciphertext')).rejects.toThrow();
    await expect(decrypt('v1:incomplete')).rejects.toThrow();
    await expect(decrypt('v2:something:something:something')).rejects.toThrow();
  });

  it('rejects ciphertext under a different current key when no previous key is set', async () => {
    const ciphertext = await encrypt('top secret');
    process.env.ENCRYPTION_KEY = KEY_B;
    await expect(decrypt(ciphertext)).rejects.toThrow();
  });

  it('falls back to the previous key during rotation', async () => {
    const ciphertext = await encrypt('secret');                 // encrypted with KEY_A
    process.env.ENCRYPTION_KEY          = KEY_B;
    process.env.ENCRYPTION_KEY_PREVIOUS = KEY_A;
    expect(await decrypt(ciphertext)).toBe('secret');
  });

  it('encryptJson / decryptJson preserves structure', async () => {
    const value = { a: 1, b: 'two', c: [3, 4] };
    const enc   = await encryptJson(value);
    const out   = await decryptJson<typeof value>(enc);
    expect(out).toEqual(value);
  });
});
