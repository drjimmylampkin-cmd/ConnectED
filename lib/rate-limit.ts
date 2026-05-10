/**
 * Sliding-window rate limiter backed by Redis when configured, with a bounded
 * in-memory fallback for tests/development. Production should set REDIS_URL or
 * UPSTASH_REDIS_REST_URL so limits are shared across instances.
 */

export interface RateLimitResult {
  allowed:    boolean;
  remaining:  number;
  resetAt:    number; // unix seconds
  retryAfter: number; // seconds until the window resets (for Retry-After header)
}

function getRedisClient() {
  const url = process.env.REDIS_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  if (!url) return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Redis = require('ioredis');
  return new Redis(url, { lazyConnect: true, enableOfflineQueue: false });
}

let _redis: ReturnType<typeof getRedisClient> | undefined;
function redis() {
  if (_redis === undefined) _redis = getRedisClient();
  return _redis;
}

const memoryBuckets = new Map<string, number[]>();
const MAX_MEMORY_BUCKETS = 5000;

function inMemoryRateLimit(namespace: string, identifier: string, opts: { limit: number; windowSec: number }): RateLimitResult {
  const key = `rl:${namespace}:${identifier}`;
  const nowMs = Date.now();
  const windowStartMs = nowMs - opts.windowSec * 1000;
  const entries = (memoryBuckets.get(key) ?? []).filter((ts) => ts > windowStartMs);
  entries.push(nowMs);
  memoryBuckets.set(key, entries);

  if (memoryBuckets.size > MAX_MEMORY_BUCKETS) {
    const firstKey = memoryBuckets.keys().next().value as string | undefined;
    if (firstKey) memoryBuckets.delete(firstKey);
  }

  const oldest = entries[0] ?? nowMs;
  const resetAt = Math.ceil((oldest + opts.windowSec * 1000) / 1000);
  const allowed = entries.length <= opts.limit;
  return {
    allowed,
    remaining: Math.max(0, opts.limit - entries.length),
    resetAt,
    retryAfter: allowed ? 0 : Math.max(1, resetAt - Math.floor(nowMs / 1000)),
  };
}

export function resetInMemoryRateLimit(): void {
  memoryBuckets.clear();
}

export async function rateLimit(
  namespace: string,
  identifier: string,
  opts: { limit: number; windowSec: number },
): Promise<RateLimitResult> {
  const client = redis();
  if (!client) return inMemoryRateLimit(namespace, identifier, opts);

  const key     = `rl:${namespace}:${identifier}`;
  const now     = Math.floor(Date.now() / 1000);
  const windowStart = now - opts.windowSec;
  const resetAt = now + opts.windowSec;

  try {
    const pipeline = client.pipeline();
    pipeline.zremrangebyscore(key, '-inf', windowStart);
    pipeline.zadd(key, now, `${now}-${crypto.randomUUID().slice(0, 8)}`);
    pipeline.zcard(key);
    pipeline.expire(key, opts.windowSec);
    const results = await pipeline.exec() as Array<[Error | null, unknown]>;

    const count      = (results[2]?.[1] as number) ?? 0;
    const remaining  = Math.max(0, opts.limit - count);
    const allowed    = count <= opts.limit;
    const retryAfter = allowed ? 0 : Math.max(1, resetAt - now);

    return { allowed, remaining, resetAt, retryAfter };
  } catch {
    if (process.env.RATE_LIMIT_FAIL_CLOSED === 'true') {
      return { allowed: false, remaining: 0, resetAt, retryAfter: opts.windowSec };
    }
    return inMemoryRateLimit(namespace, identifier, opts);
  }
}
