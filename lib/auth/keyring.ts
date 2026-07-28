export type JwtSigningAlg = 'HS256' | 'RS256';

export type SigningKey = {
  kid: string;
  alg: JwtSigningAlg;
  privateKeyPem?: string;
  publicKeyPem?: string;
  secret?: string;
  notBefore?: number;
  notAfter?: number;
};

export function getActiveSigningKey(): SigningKey {
  const alg = (process.env.JWT_ALG ?? 'HS256') as JwtSigningAlg;

  if (alg === 'RS256') {
    const kid = process.env.JWT_KEY_ID;
    const privateKeyPem = process.env.JWT_PRIVATE_KEY_PEM;
    const publicKeyPem = process.env.JWT_PUBLIC_KEY_PEM;

    if (!kid || !privateKeyPem || !publicKeyPem) {
      throw new Error('RS256 requires JWT_KEY_ID, JWT_PRIVATE_KEY_PEM, and JWT_PUBLIC_KEY_PEM');
    }

    return { kid, alg, privateKeyPem, publicKeyPem };
  }

  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be set and at least 32 characters long');
  }

  return { kid: process.env.JWT_KEY_ID ?? 'hs256-local', alg: 'HS256', secret };
}

function isSigningKey(obj: unknown): obj is SigningKey {
  if (!obj || typeof obj !== 'object') return false;
  const record = obj as Record<string, unknown>;
  return typeof record.kid === 'string' && (record.alg === 'HS256' || record.alg === 'RS256');
}

export function getVerificationKeys(): SigningKey[] {
  const active = getActiveSigningKey();
  const previousRaw = process.env.JWT_PREVIOUS_KEYS_JSON;

  if (!previousRaw) return [active];

  let parsed: unknown;
  try {
    parsed = JSON.parse(previousRaw);
  } catch {
    throw new Error('JWT_PREVIOUS_KEYS_JSON is not valid JSON');
  }

  if (!Array.isArray(parsed)) {
    throw new Error('JWT_PREVIOUS_KEYS_JSON must be a JSON array');
  }

  const previous = parsed.filter(isSigningKey);
  if (previous.length !== parsed.length) {
    throw new Error('JWT_PREVIOUS_KEYS_JSON contains entries missing required kid/alg fields');
  }

  return [active, ...previous];
}
