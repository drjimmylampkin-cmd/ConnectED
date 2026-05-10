/**
 * Storage adapter for binary uploads.
 *
 * Two implementations:
 *   - `s3`    — production. Uses @aws-sdk/client-s3, dynamically required so
 *               the dependency is only needed when S3_BUCKET is configured.
 *   - `local` — development / preview. Writes to a configurable directory
 *               on disk and serves bytes through GET /api/uploads/[id].
 *
 * Selection happens in `getStorageAdapter()` based on env vars:
 *   - S3_BUCKET set            → S3
 *   - LOCAL_UPLOAD_DIR set     → local
 *   - neither                  → local with default `.uploads/` path
 *                                (refuses to start in production)
 */

import { localStorageAdapter, type LocalConfig } from './local';
import { s3StorageAdapter, type S3Config } from './s3';

export interface PutObjectInput {
  /** Storage key — schools/<schoolId>/uploads/<userId>/<id>-<safeName> */
  key:         string;
  body:        Uint8Array;
  contentType: string;
}

export interface PutObjectResult {
  /** Provider-specific identifier; same as input key for both adapters. */
  storageKey: string;
  /** Public URL for the object (S3) or `/api/uploads/<id>` for local. */
  url:        string;
  /** "s3" or "local" — written into UploadedFile.storageProvider. */
  provider:   'local' | 's3';
}

export interface GetObjectStream {
  body:        ReadableStream<Uint8Array> | NodeJS.ReadableStream;
  contentType: string;
  sizeBytes:   number;
}

export interface StorageAdapter {
  readonly provider: 'local' | 's3';
  put(input: PutObjectInput): Promise<PutObjectResult>;
  get(storageKey: string): Promise<GetObjectStream>;
  delete(storageKey: string): Promise<void>;
}

let cached: StorageAdapter | null = null;

export function getStorageAdapter(): StorageAdapter {
  if (cached) return cached;

  if (process.env.S3_BUCKET) {
    const cfg: S3Config = {
      bucket:    process.env.S3_BUCKET,
      region:    process.env.AWS_REGION ?? 'us-east-1',
      cdnHost:   process.env.CDN_HOST,
      endpoint:  process.env.S3_ENDPOINT,
      forcePath: process.env.S3_FORCE_PATH_STYLE === 'true',
    };
    cached = s3StorageAdapter(cfg);
    return cached;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'Storage misconfigured: S3_BUCKET must be set in production. ' +
      'Set S3_BUCKET, AWS_REGION, and (optionally) CDN_HOST.',
    );
  }

  const cfg: LocalConfig = {
    rootDir: process.env.LOCAL_UPLOAD_DIR ?? '.uploads',
  };
  cached = localStorageAdapter(cfg);
  return cached;
}

/**
 * Build a deterministic, safe storage key for an uploaded file.
 * Path: `schools/<schoolId>/uploads/<userId>/<isoTime>-<safeFilename>`
 */
export function buildStorageKey(input: {
  schoolId: string;
  userId:   string;
  filename: string;
}): string {
  const safe = input.filename.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 200);
  const ts   = new Date().toISOString().replace(/[:.]/g, '-');
  return `schools/${input.schoolId}/uploads/${input.userId}/${ts}-${safe}`;
}

/** Reset cached adapter — used by tests to force re-resolution. */
export function _resetStorageAdapter(): void {
  cached = null;
}
