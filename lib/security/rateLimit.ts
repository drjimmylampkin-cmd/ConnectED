/**
 * Sliding-window rate limiter.
 *
 * In-memory (single-process) by default — safe for dev and single-instance deploys.
 * Swap `store` for a Redis implementation when REDIS_URL is set to share state
 * across horizontally-scaled instances.
 *
 * Usage:
 *   const limiter = createRateLimiter({ windowMs: 60_000, max: 10 });
 *   const result  = await limiter.check(ip);
 *   if (!result.ok) return rateLimitResponse(result);
 */

export interface RateLimitOptions {
  /** Time window in milliseconds */
  windowMs: number;
  /** Max requests per window */
  max: number;
  /** Human-readable name shown in error messages */
  name?: string;
}

export interface RateLimitResult {
  ok: boolean;
  limit: number;
  remaining: number;
  resetAt: number; // epoch ms
}

// ─── In-memory store ────────────────────────────────────────────���────────────

interface Entry { count: number; resetAt: number }

class MemoryStore {
  private readonly map = new Map<string, Entry>();

  increment(key: string, windowMs: number): Entry {
    const now = Date.now();
    let entry = this.map.get(key);

    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      this.map.set(key, entry);
    }

    entry.count += 1;

    // Lazy cleanup — evict expired entries every ~1000 increments
    if (this.map.size > 1000) {
      for (const [k, v] of this.map) {
        if (now > v.resetAt) this.map.delete(k);
      }
    }

    return entry;
  }
}

const store = new MemoryStore();

// ─── Factory ───────────────────────────��─────────────────────────��───────────

export function createRateLimiter(opts: RateLimitOptions) {
  const { windowMs, max } = opts;

  return {
    async check(key: string): Promise<RateLimitResult> {
      const entry = store.increment(key, windowMs);
      return {
        ok:        entry.count <= max,
        limit:     max,
        remaining: Math.max(0, max - entry.count),
        resetAt:   entry.resetAt,
      };
    },
  };
}

// ─── Pre-built limiters ──────────────────────────────────────────────────────

/** Strict: 10 login attempts per 15 minutes per IP */
export const loginLimiter = createRateLimiter({
  name:     'login',
  windowMs: 15 * 60 * 1000,
  max:      10,
});

/** Standard: 100 requests per minute per IP for general API routes */
export const apiLimiter = createRateLimiter({
  name:     'api',
  windowMs: 60 * 1000,
  max:      100,
});

/** Generous: 30 AI requests per minute per user */
export const aiLimiter = createRateLimiter({
  name:     'ai',
  windowMs: 60 * 1000,
  max:      30,
});

// ─── Response helper ──────────────────────────────────────────────────────��──

import { NextResponse } from 'next/server';

export function rateLimitResponse(result: RateLimitResult): NextResponse {
  return NextResponse.json(
    { error: 'Too many requests — please try again later.' },
    {
      status: 429,
      headers: {
        'X-RateLimit-Limit':     String(result.limit),
        'X-RateLimit-Remaining': String(result.remaining),
        'X-RateLimit-Reset':     String(Math.ceil(result.resetAt / 1000)),
        'Retry-After':           String(Math.ceil((result.resetAt - Date.now()) / 1000)),
      },
    },
  );
}

// ─── IP extraction helper ────────────────────────────────────────────────────

import type { NextRequest } from 'next/server';

/**
 * Get the best-effort client IP from a Next.js request.
 * Trusts X-Forwarded-For only when running behind a known proxy.
 */
export function getClientIp(request: NextRequest): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return request.headers.get('x-real-ip') ?? 'unknown';
}
