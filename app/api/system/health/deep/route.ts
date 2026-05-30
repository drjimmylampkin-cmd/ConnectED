/**
 * GET /api/system/health/deep
 *
 * Active dependency health probe. Hits Postgres with a `SELECT 1`
 * round-trip and Redis with a `PING`, reports per-dependency latency,
 * and returns HTTP 503 if any dependency is unreachable.
 *
 * Gated on audit:read:school so it's not a public liveness endpoint —
 * use the existing /api/system/health route for unauthenticated
 * "process is alive" checks.
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { guardRoute } from '@/lib/api/route-guard';
import { ok, err, handleError } from '@/lib/api/response';

export const runtime = 'nodejs';

interface CheckResult {
  ok: boolean;
  latencyMs?: number;
  reason?: string;
}

async function checkDatabase(): Promise<CheckResult> {
  const start = Date.now();
  try {
    await db.$queryRaw`SELECT 1`;
    return { ok: true, latencyMs: Date.now() - start };
  } catch (error) {
    return {
      ok: false,
      latencyMs: Date.now() - start,
      reason: error instanceof Error ? error.message : String(error),
    };
  }
}

async function checkRedis(): Promise<CheckResult> {
  if (!process.env.REDIS_URL) {
    return { ok: false, reason: 'REDIS_URL not configured' };
  }

  let client: { ping: () => Promise<string>; quit: () => Promise<unknown> } | null = null;
  const start = Date.now();
  try {
    const { default: IORedis } = await import('ioredis');
    client = new IORedis(process.env.REDIS_URL, {
      maxRetriesPerRequest: 1,
      connectTimeout: 1500,
      lazyConnect: false,
    });

    await client.ping();
    return { ok: true, latencyMs: Date.now() - start };
  } catch (error) {
    return {
      ok: false,
      latencyMs: Date.now() - start,
      reason: error instanceof Error ? error.message : String(error),
    };
  } finally {
    if (client) {
      try {
        await client.quit();
      } catch {
        // best-effort close; never block the response on it
      }
    }
  }
}

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'audit',
      action: 'read',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'system.health.deep',
      rateLimitMax: 30,
      rateLimitWindowSec: 60,
    });

    if (!guarded.ok) return guarded.response;

    const [database, redis] = await Promise.all([
      checkDatabase(),
      checkRedis(),
    ]);

    const healthy = database.ok && redis.ok;

    if (!healthy) {
      return NextResponse.json(
        err('System unhealthy', { database, redis }),
        { status: 503 },
      );
    }

    return ok({
      status: 'healthy',
      checks: { database, redis },
    });
  });
}
