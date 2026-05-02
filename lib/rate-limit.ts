/**
 * Sliding-window rate limiter backed by ioredis (Upstash-compatible).
 *
 * Usage:
 *   const result = await rateLimit('login', ip, { limit: 5, windowSec: 60 });
 *   if (!result.allowed) return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
 *
 * Falls back to allowing all requests when REDIS_URL is not configured,
 * so the app continues to work in demo / dev mode without Redis.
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

export async function rateLimit(
  namespace: string,
  identifier: string,
  opts: { limit: number; windowSec: number },
): Promise<RateLimitResult> {
  const client = redis();
  if (!client) {
    return { allowed: true, remaining: opts.limit - 1, resetAt: 0, retryAfter: 0 };
  }

  const key     = `rl:${namespace}:${identifier}`;
  const now     = Math.floor(Date.now() / 1000);
  const windowStart = now - opts.windowSec;
  const resetAt = now + opts.windowSec;

  try {
    // Sliding log: zrangebyscore + zadd + expire in a pipeline
    const pipeline = client.pipeline();
    pipeline.zremrangebyscore(key, '-inf', windowStart);
    pipeline.zadd(key, now, `${now}-${crypto.randomUUID().slice(0, 8)}`);
    pipeline.zcard(key);
    pipeline.expire(key, opts.windowSec);
    const results = await pipeline.exec() as Array<[Error | null, unknown]>;

    const count      = (results[2]?.[1] as number) ?? 0;
    const remaining  = Math.max(0, opts.limit - count);
    const allowed    = count <= opts.limit;
    const retryAfter = allowed ? 0 : Math.max(0, resetAt - now);

    return { allowed, remaining, resetAt, retryAfter };
  } catch {
    // Redis unavailable — fail open to avoid blocking logins
    return { allowed: true, remaining: opts.limit - 1, resetAt, retryAfter: 0 };
  }
}
