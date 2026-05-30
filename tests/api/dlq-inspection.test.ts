/**
 * Contract: the DLQ inspection lib is read-only, returns a structured
 * "not configured" payload when REDIS_URL is unset, and validates the
 * queue name against an explicit allowlist.
 *
 * Functional test: when REDIS_URL is unset, the helper returns
 * redisConfigured=false without throwing.
 */

import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  INSPECTABLE_QUEUE_NAMES,
  inspectFailedJobs,
} from '@/lib/jobs/dlq';

const ROOT = path.resolve(__dirname, '..', '..');

function read(rel: string): string {
  return readFileSync(path.join(ROOT, rel), 'utf8');
}

describe('DLQ inspection', () => {
  const libSource = read('lib/jobs/dlq.ts');
  const routeSource = read('app/api/system/queues/[name]/failed/route.ts');

  it('exposes a fixed allowlist of inspectable queue names', () => {
    expect(INSPECTABLE_QUEUE_NAMES.size).toBeGreaterThan(0);
    expect(INSPECTABLE_QUEUE_NAMES.has('intelligence')).toBe(true);
    expect(INSPECTABLE_QUEUE_NAMES.has('webhooks')).toBe(true);
  });

  it('never re-queues, deletes, or mutates jobs', () => {
    const forbidden = /\b(retry|remove|moveToFailed|moveToCompleted|drain|obliterate|clean)\s*\(/;
    expect(forbidden.test(libSource)).toBe(false);
  });

  it('returns redisConfigured=false when REDIS_URL is unset', async () => {
    const original = process.env.REDIS_URL;
    delete process.env.REDIS_URL;
    try {
      const result = await inspectFailedJobs({ queueName: 'intelligence' });
      expect(result.redisConfigured).toBe(false);
      expect(result.failedCount).toBe(0);
      expect(result.failures).toEqual([]);
      expect(result.error).toBeUndefined();
    } finally {
      if (original !== undefined) process.env.REDIS_URL = original;
    }
  });

  it('route gates on audit:read:school and validates the queue name', () => {
    expect(routeSource).toMatch(/resource:\s*['"]audit['"]/);
    expect(routeSource).toMatch(/INSPECTABLE_QUEUE_NAMES\.has/);
    expect(routeSource).toMatch(/Unknown queue/);
  });

  it('limit is clamped to a safe range', () => {
    expect(libSource).toMatch(/Math\.min\(Math\.max\(input\.limit\s*\?\?\s*25,\s*1\),\s*100\)/);
  });
});
