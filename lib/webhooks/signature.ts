export const WEBHOOK_SIGNATURE_HEADER = 'X-ConnectED-Signature';
export const WEBHOOK_TIMESTAMP_HEADER = 'X-ConnectED-Timestamp';

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function signWebhookPayload(secret: string, body: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
  return 'sha256=' + Buffer.from(sig).toString('hex');
}

export async function verifyWebhookSignature(secret: string, body: string, signature: string): Promise<boolean> {
  if (!signature.startsWith('sha256=')) return false;
  const expected = await signWebhookPayload(secret, body);
  return timingSafeEqualHex(expected, signature);
}
