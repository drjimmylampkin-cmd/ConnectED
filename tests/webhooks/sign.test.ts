import { describe, it, expect } from 'vitest';
import { signPayload } from '@/lib/webhooks';

describe('webhooks.signPayload', () => {
  it('produces a sha256= prefixed hex digest', async () => {
    const sig = await signPayload('whsec_demo', '{"event":"x"}');
    expect(sig).toMatch(/^sha256=[0-9a-f]+$/);
    expect(sig.length).toBe('sha256='.length + 64); // 256 bits / 4 = 64 hex
  });

  it('is deterministic for the same secret + body', async () => {
    const a = await signPayload('s', 'hello');
    const b = await signPayload('s', 'hello');
    expect(a).toBe(b);
  });

  it('changes when the body changes', async () => {
    const a = await signPayload('s', 'a');
    const b = await signPayload('s', 'b');
    expect(a).not.toBe(b);
  });

  it('changes when the secret changes', async () => {
    const a = await signPayload('s1', 'hello');
    const b = await signPayload('s2', 'hello');
    expect(a).not.toBe(b);
  });

  it('matches a known reference vector', async () => {
    // RFC 4231 test case 1 (key = 0x0b * 20, data = "Hi There")
    // HMAC-SHA-256: b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7
    const secret = '\x0b'.repeat(20);
    const sig = await signPayload(secret, 'Hi There');
    expect(sig).toBe('sha256=b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7');
  });
});
