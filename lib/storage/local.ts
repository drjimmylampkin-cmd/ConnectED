/**
 * Local-filesystem storage adapter.
 *
 * Writes uploaded bytes to `<rootDir>/<storageKey>` and serves them through
 * GET /api/uploads/[id], which reads the row and streams the file from disk.
 *
 * Use only in dev / preview / test environments. Does not handle replication,
 * encryption at rest beyond the host filesystem, or signed URLs. The
 * production storage adapter is `lib/storage/s3.ts`.
 */

import { promises as fs, createReadStream, statSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import type { StorageAdapter, PutObjectInput, PutObjectResult, GetObjectStream } from './index';

export interface LocalConfig {
  /** Filesystem root for uploads. Created on first write. */
  rootDir: string;
}

export function localStorageAdapter(cfg: LocalConfig): StorageAdapter {
  const root = resolve(process.cwd(), cfg.rootDir);

  function safePath(storageKey: string): string {
    const target = resolve(root, storageKey);
    if (!target.startsWith(root + sep) && target !== root) {
      throw new Error('Storage key escapes root directory');
    }
    return target;
  }

  return {
    provider: 'local',

    async put(input: PutObjectInput): Promise<PutObjectResult> {
      const target = safePath(input.key);
      await fs.mkdir(dirname(target), { recursive: true });
      await fs.writeFile(target, input.body);
      // Sidecar metadata file holds the contentType so GET can serve the
      // correct header without consulting the DB. The route itself prefers
      // the DB-stored mimeType; this is a fallback.
      await fs.writeFile(target + '.meta', JSON.stringify({ contentType: input.contentType }));
      return {
        storageKey: input.key,
        url:        '', // route fills in /api/uploads/<id> from the persisted UploadedFile.id
        provider:   'local',
      };
    },

    async get(storageKey: string): Promise<GetObjectStream> {
      const target = safePath(storageKey);
      const stat   = statSync(target);
      let contentType = 'application/octet-stream';
      try {
        const meta = JSON.parse(await fs.readFile(target + '.meta', 'utf8'));
        if (typeof meta.contentType === 'string') contentType = meta.contentType;
      } catch {
        // sidecar missing or unreadable — fall through with default content type
      }
      return {
        body:        createReadStream(target),
        contentType,
        sizeBytes:   stat.size,
      };
    },

    async delete(storageKey: string): Promise<void> {
      const target = safePath(storageKey);
      await fs.rm(target, { force: true });
      await fs.rm(target + '.meta', { force: true });
    },
  };

  // (unused) keeps the file-level imports referenced for tree-shakers.
  void join;
}
