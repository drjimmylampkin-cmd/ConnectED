/**
 * JWT utilities — sign, verify, and rotate tokens.
 *
 * Uses the Web Crypto API (available in Node 18+ and Edge Runtime) so this
 * module runs in both Next.js middleware and server actions without polyfills.
 *
 * Algorithm: HS256 (HMAC-SHA-256) — upgrade to RS256/ES256 when a KMS is added.
 */

import type { SessionPayload } from '@/types/auth';
import { TOKEN_TTL_SECONDS } from './constants';

// ─── helpers ────────────────────────────────────────────────────────────────

function b64url(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Buffer.from(bytes)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function b64urlDecode(s: string): Uint8Array {
  const padded = s.replace(/-/g, '+').replace(/_/g, '/');
  const pad = (4 - (padded.length % 4)) % 4;
  return Uint8Array.from(Buffer.from(padded + '='.repeat(pad), 'base64'));
}

async function importKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be set and at least 32 characters long');
  }
  return secret;
}

// ─── public API ─────────────────────────────────────────────────────────────

/**
 * Sign a JWT payload. Returns a compact JWS string.
 * @param payload  Fields to embed — iat/exp are set automatically if omitted.
 * @param ttl      Lifetime in seconds (default: TOKEN_TTL_SECONDS).
 */
export async function signToken(
  payload: Omit<SessionPayload, 'iat' | 'exp' | 'userId'> & { userId?: string },
  ttl: number = TOKEN_TTL_SECONDS,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: SessionPayload = { ...payload, userId: payload.userId ?? payload.sub, iat: now, exp: now + ttl };

  const header = b64url(new TextEncoder().encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const body   = b64url(new TextEncoder().encode(JSON.stringify(fullPayload)));
  const key    = await importKey(getSecret());
  const sig    = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${header}.${body}`));

  return `${header}.${body}.${b64url(sig)}`;
}

/**
 * Verify a JWT string. Returns the decoded payload or throws.
 * Throws with descriptive messages so callers can map to 401/403.
 */
export async function verifyToken(token: string): Promise<SessionPayload> {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Malformed token');

  const [header, body, signature] = parts;
  const key = await importKey(getSecret());
  const valid = await crypto.subtle.verify(
    'HMAC',
    key,
    b64urlDecode(signature),
    new TextEncoder().encode(`${header}.${body}`),
  );
  if (!valid) throw new Error('Invalid token signature');

  const payload: SessionPayload = JSON.parse(new TextDecoder().decode(b64urlDecode(body)));
  payload.userId = payload.userId ?? payload.sub;
  if (payload.exp < Math.floor(Date.now() / 1000)) throw new Error('Token expired');

  return payload;
}

/**
 * Hash a token's jti using SHA-256 for storage in the database.
 * We never store the raw JWT — only this digest.
 */
export async function hashTokenId(jti: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(jti));
  return Buffer.from(digest).toString('hex');
}

/**
 * Extract the payload without verifying — useful for reading claims from an
 * expired token during refresh. NEVER trust the result for authorization.
 */
export function decodeTokenUnsafe(token: string): Partial<SessionPayload> | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    return JSON.parse(new TextDecoder().decode(b64urlDecode(parts[1])));
  } catch {
    return null;
  }
}
