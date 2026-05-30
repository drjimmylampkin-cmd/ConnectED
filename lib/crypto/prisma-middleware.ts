/**
 * Prisma `$use` middleware that transparently encrypts and decrypts
 * sensitive fields at rest using AES-256-GCM (lib/crypto/encrypt.ts).
 *
 * Fields registered below are:
 *  - encrypted on create / update / upsert / createMany / updateMany
 *  - decrypted on every read (findUnique / findFirst / findMany / etc.)
 *
 * The encryption format includes a `v1:` version prefix, so values are
 * idempotent — already-encrypted ciphertext is detected and not re-encrypted.
 * This makes the middleware safe to enable on a partially-migrated table:
 * legacy plaintext rows continue to read as plaintext until the next write
 * encrypts them.
 */

import { encrypt, decrypt, encryptJson, decryptJson } from './encrypt';
import { logger } from '@/lib/logger';

interface FieldSpec {
  field: string;
  isJson?: boolean;
}

interface ModelSpec {
  model: string;
  fields: FieldSpec[];
}

const ENCRYPTED_MODELS: ModelSpec[] = [
  { model: 'User',        fields: [{ field: 'mfaSecret' }] },
  { model: 'Integration', fields: [{ field: 'config', isJson: true }] },
  { model: 'Webhook',     fields: [{ field: 'secret' }] },
];

const CIPHERTEXT_PREFIX = 'v1:';

function looksLikeCiphertext(value: unknown): boolean {
  return typeof value === 'string' && value.startsWith(CIPHERTEXT_PREFIX);
}

async function encryptValue(spec: FieldSpec, value: unknown): Promise<unknown> {
  if (value == null) return value;
  if (looksLikeCiphertext(value)) return value;
  if (spec.isJson) return encryptJson(value);
  if (typeof value === 'string') return encrypt(value);
  return value;
}

async function decryptValue(spec: FieldSpec, value: unknown): Promise<unknown> {
  if (!looksLikeCiphertext(value)) return value;
  if (spec.isJson) return decryptJson(value as string);
  return decrypt(value as string);
}

async function transformWrite(spec: ModelSpec, data: Record<string, unknown>): Promise<void> {
  for (const f of spec.fields) {
    if (Object.prototype.hasOwnProperty.call(data, f.field)) {
      data[f.field] = await encryptValue(f, data[f.field]);
    }
  }
}

async function transformRead(spec: ModelSpec, row: Record<string, unknown>): Promise<void> {
  for (const f of spec.fields) {
    if (Object.prototype.hasOwnProperty.call(row, f.field)) {
      const original = row[f.field];
      try {
        row[f.field] = await decryptValue(f, original);
      } catch (err) {
        // A single corrupt, truncated, or wrong-key value must not crash the
        // whole read (e.g. one bad row blowing up an entire findMany). Leave the
        // value untouched and surface it for investigation. The value stays as
        // stored ciphertext rather than leaking anything.
        logger.error('Field decryption failed; leaving value as-is', {
          model: spec.model,
          field: f.field,
          error: err instanceof Error ? err.message : String(err),
        });
        row[f.field] = original;
      }
    }
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MiddlewareParams = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MiddlewareNext = (p: MiddlewareParams) => Promise<any>;

export async function cryptoMiddleware(
  params: MiddlewareParams,
  next: MiddlewareNext,
// eslint-disable-next-line @typescript-eslint/no-explicit-any
): Promise<any> {
  const spec = ENCRYPTED_MODELS.find(m => m.model === params.model);
  if (!spec) return next(params);

  switch (params.action) {
    case 'create':
    case 'update': {
      const data = params.args?.data as Record<string, unknown> | undefined;
      if (data) await transformWrite(spec, data);
      break;
    }
    case 'updateMany': {
      const data = params.args?.data as Record<string, unknown> | undefined;
      if (data) await transformWrite(spec, data);
      break;
    }
    case 'createMany': {
      const rows = params.args?.data as Record<string, unknown> | Record<string, unknown>[] | undefined;
      if (Array.isArray(rows)) {
        for (const row of rows) await transformWrite(spec, row);
      } else if (rows) {
        await transformWrite(spec, rows);
      }
      break;
    }
    case 'upsert': {
      const create = params.args?.create as Record<string, unknown> | undefined;
      const update = params.args?.update as Record<string, unknown> | undefined;
      if (create) await transformWrite(spec, create);
      if (update) await transformWrite(spec, update);
      break;
    }
  }

  const result = await next(params);

  if (Array.isArray(result)) {
    for (const row of result) {
      if (row && typeof row === 'object') await transformRead(spec, row as Record<string, unknown>);
    }
  } else if (result && typeof result === 'object') {
    await transformRead(spec, result as Record<string, unknown>);
  }

  return result;
}
