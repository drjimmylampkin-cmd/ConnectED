/**
 * Application-layer AES-256-GCM encryption for sensitive fields.
 *
 * Encrypted format (all base64url-encoded, colon-separated):
 *   v1:<iv-base64url>:<tag-base64url>:<ciphertext-base64url>
 *
 * Key: ENCRYPTION_KEY env var — 32-byte hex string (64 hex chars).
 * Generate with:  openssl rand -hex 32
 *
 * Key rotation: set ENCRYPTION_KEY_PREVIOUS to the old key when rotating.
 * decrypt() will try the current key first, then fall back to the previous key.
 * Re-encrypt values with the new key after migration is complete.
 *
 * Never store raw plaintext for mfaSecret or Integration.config — always
 * pass these fields through encrypt() before writing and decrypt() after reading.
 */

const VERSION  = 'v1';
const ALG      = { name: 'AES-GCM', length: 256 } as const;
const IV_BYTES = 12; // 96-bit IV — NIST recommended for GCM

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function getKeyMaterial(): Uint8Array {
  const hex = process.env.ENCRYPTION_KEY;
  if (!hex || hex.length !== 64) {
    throw new Error('ENCRYPTION_KEY must be set to a 64-character hex string (32 bytes)');
  }
  return hexToBytes(hex);
}

function getPreviousKeyMaterial(): Uint8Array | null {
  const hex = process.env.ENCRYPTION_KEY_PREVIOUS;
  if (!hex) return null;
  if (hex.length !== 64) {
    throw new Error('ENCRYPTION_KEY_PREVIOUS must be a 64-character hex string (32 bytes)');
  }
  return hexToBytes(hex);
}

async function importKey(material: Uint8Array): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', material, ALG, false, ['encrypt', 'decrypt']);
}

function b64url(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Buffer.from(bytes).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(s: string): Uint8Array {
  const padded = s.replace(/-/g, '+').replace(/_/g, '/');
  const pad    = (4 - (padded.length % 4)) % 4;
  return Uint8Array.from(Buffer.from(padded + '='.repeat(pad), 'base64'));
}

/**
 * Encrypt a plaintext string. Returns a versioned, self-contained ciphertext
 * string safe to store in the database.
 */
export async function encrypt(plaintext: string): Promise<string> {
  const key = await importKey(getKeyMaterial());
  const iv  = crypto.getRandomValues(new Uint8Array(IV_BYTES));

  const encoded    = new TextEncoder().encode(plaintext);
  const cipherBuf  = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);

  // GCM appends 16-byte auth tag at the end of cipherBuf
  const cipher = new Uint8Array(cipherBuf);
  const tag    = cipher.slice(-16);
  const body   = cipher.slice(0, -16);

  return `${VERSION}:${b64url(iv)}:${b64url(tag)}:${b64url(body)}`;
}

async function decryptWithKey(ciphertext: string, keyMaterial: Uint8Array): Promise<string> {
  const parts = ciphertext.split(':');
  if (parts.length !== 4 || parts[0] !== VERSION) {
    throw new Error('Invalid ciphertext format');
  }
  const [, ivB64, tagB64, bodyB64] = parts;

  const key    = await importKey(keyMaterial);
  const iv     = fromB64url(ivB64);
  const tag    = fromB64url(tagB64);
  const body   = fromB64url(bodyB64);

  // Reconstruct body+tag in a single buffer for SubtleCrypto
  const combined = new Uint8Array(body.length + tag.length);
  combined.set(body);
  combined.set(tag, body.length);

  const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, combined);
  return new TextDecoder().decode(plainBuf);
}


export function isEncryptedValue(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith(`${VERSION}:`);
}

export async function decryptWithKeyStatus(ciphertext: string): Promise<{ plaintext: string; usedPreviousKey: boolean }> {
  try {
    return { plaintext: await decryptWithKey(ciphertext, getKeyMaterial()), usedPreviousKey: false };
  } catch (primaryErr) {
    const prev = getPreviousKeyMaterial();
    if (!prev) throw primaryErr;
    return { plaintext: await decryptWithKey(ciphertext, prev), usedPreviousKey: true };
  }
}

export async function rotateEncryptedValueIfNeeded(ciphertext: string): Promise<{ value: string; rotated: boolean }> {
  const result = await decryptWithKeyStatus(ciphertext);
  if (!result.usedPreviousKey) return { value: ciphertext, rotated: false };
  return { value: await encrypt(result.plaintext), rotated: true };
}

/**
 * Decrypt a ciphertext string produced by encrypt().
 * Tries the current ENCRYPTION_KEY first; falls back to ENCRYPTION_KEY_PREVIOUS
 * to support zero-downtime key rotation.
 * Throws if the format is invalid or no key can decrypt the value.
 */
export async function decrypt(ciphertext: string): Promise<string> {
  return (await decryptWithKeyStatus(ciphertext)).plaintext;
}

/**
 * Convenience: encrypt a JSON-serialisable value.
 */
export async function encryptJson(value: unknown): Promise<string> {
  return encrypt(JSON.stringify(value));
}

/**
 * Convenience: decrypt and JSON-parse a value encrypted with encryptJson().
 */
export async function decryptJson<T = unknown>(ciphertext: string): Promise<T> {
  return JSON.parse(await decrypt(ciphertext)) as T;
}
