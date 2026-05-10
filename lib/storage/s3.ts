/**
 * S3-compatible storage adapter (AWS S3, Cloudflare R2, MinIO, etc.).
 *
 * @aws-sdk/client-s3 is dynamically required so the dependency is only
 * needed when S3_BUCKET is configured. To use this adapter:
 *   npm install @aws-sdk/client-s3
 * and set S3_BUCKET, AWS_REGION, and credentials (AWS_ACCESS_KEY_ID /
 * AWS_SECRET_ACCESS_KEY, or instance/role credentials in EKS).
 */

import type { StorageAdapter, PutObjectInput, PutObjectResult, GetObjectStream } from './index';

export interface S3Config {
  bucket:    string;
  region:    string;
  cdnHost?:  string;            // Public CDN host; if unset, returns s3:// path
  endpoint?: string;            // R2 / MinIO override
  forcePath?: boolean;          // Path-style addressing for non-AWS S3
}

export function s3StorageAdapter(cfg: S3Config): StorageAdapter {
  // Dynamic require so the dependency is optional. The error message guides
  // operators to install the SDK only if they actually need S3.
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
  let sdk: any;
  function loadSdk() {
    if (sdk) return sdk;
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      sdk = require('@aws-sdk/client-s3');
      return sdk;
    } catch {
      throw new Error(
        '@aws-sdk/client-s3 is required for S3 storage but is not installed. ' +
        'Run `npm install @aws-sdk/client-s3` or unset S3_BUCKET to fall back to local storage.',
      );
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let client: any;
  function getClient() {
    if (client) return client;
    const { S3Client } = loadSdk();
    client = new S3Client({
      region:           cfg.region,
      ...(cfg.endpoint  ? { endpoint: cfg.endpoint } : {}),
      ...(cfg.forcePath ? { forcePathStyle: true }   : {}),
    });
    return client;
  }

  function publicUrl(key: string): string {
    if (cfg.cdnHost) return `https://${cfg.cdnHost}/${key}`;
    if (cfg.endpoint) {
      const host = cfg.endpoint.replace(/^https?:\/\//, '');
      return cfg.forcePath
        ? `https://${host}/${cfg.bucket}/${key}`
        : `https://${cfg.bucket}.${host}/${key}`;
    }
    return `https://${cfg.bucket}.s3.${cfg.region}.amazonaws.com/${key}`;
  }

  return {
    provider: 's3',

    async put(input: PutObjectInput): Promise<PutObjectResult> {
      const { PutObjectCommand } = loadSdk();
      await getClient().send(
        new PutObjectCommand({
          Bucket:      cfg.bucket,
          Key:         input.key,
          Body:        input.body,
          ContentType: input.contentType,
        }),
      );
      return {
        storageKey: input.key,
        url:        publicUrl(input.key),
        provider:   's3',
      };
    },

    async get(storageKey: string): Promise<GetObjectStream> {
      const { GetObjectCommand } = loadSdk();
      const result = await getClient().send(
        new GetObjectCommand({ Bucket: cfg.bucket, Key: storageKey }),
      );
      const body = result.Body as ReadableStream<Uint8Array> | NodeJS.ReadableStream | undefined;
      if (!body) throw new Error('S3 object missing body');
      return {
        body,
        contentType: (result.ContentType as string | undefined) ?? 'application/octet-stream',
        sizeBytes:   Number(result.ContentLength ?? 0),
      };
    },

    async delete(storageKey: string): Promise<void> {
      const { DeleteObjectCommand } = loadSdk();
      await getClient().send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: storageKey }));
    },
  };
}
