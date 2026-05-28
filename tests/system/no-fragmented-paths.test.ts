import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();

describe('canonical worker paths', () => {
  it('uses canonical intelligence worker path only', () => {
    expect(existsSync(join(root, 'lib/jobs/workers/intelligence.worker.ts'))).toBe(true);
    expect(existsSync(join(root, 'lib/jobs/intelligence-worker.ts'))).toBe(false);
    expect(existsSync(join(root, 'lib/jobs/intelligence.worker.ts'))).toBe(false);
  });

  it('uses canonical webhook worker path only', () => {
    expect(existsSync(join(root, 'lib/jobs/workers/webhook.worker.ts'))).toBe(true);
    expect(existsSync(join(root, 'lib/jobs/webhook-worker.ts'))).toBe(false);
    expect(existsSync(join(root, 'lib/jobs/webhook.worker.ts'))).toBe(false);
  });

  it('exposes the workers barrel export', () => {
    expect(existsSync(join(root, 'lib/jobs/workers/index.ts'))).toBe(true);
  });
});
