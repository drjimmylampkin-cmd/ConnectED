/**
 * GET /api/health
 *
 * Standard health-check endpoint for load-balancer and container probes.
 * Returns 200 with service metadata when healthy, 503 when degraded.
 *
 * Checks:
 *   - App server (always passing if this route responds)
 *   - Database connectivity  (skipped when DATABASE_URL not set)
 *   - Redis connectivity     (skipped when REDIS_URL not set)
 *   - AI service             (always non-blocking — degraded, not down)
 */

export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { logger } from '@/lib/logger';

type ServiceStatus = 'ok' | 'degraded' | 'down' | 'skipped';

function safeError(context: string, err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  logger.error(`Health check failed: ${context}`, { error: msg });
  // Return a category, not raw internals — avoids leaking DB connection strings, hostnames, etc.
  if (/connect|ECONNREFUSED|timeout/i.test(msg)) return 'Connection failed';
  if (/auth|credential|password|denied/i.test(msg)) return 'Authentication error';
  if (/not found|ENOTFOUND/i.test(msg)) return 'Host not found';
  return 'Service unavailable';
}

interface ServiceCheck { name: string; status: ServiceStatus; latencyMs?: number; error?: string }

async function checkDatabase(): Promise<ServiceCheck> {
  if (!process.env.DATABASE_URL) return { name: 'database', status: 'skipped' };
  const start = Date.now();
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PrismaClient } = require('@prisma/client');
    const db = new PrismaClient();
    await db.$queryRaw`SELECT 1`;
    await db.$disconnect();
    return { name: 'database', status: 'ok', latencyMs: Date.now() - start };
  } catch (err) {
    return { name: 'database', status: 'down', error: safeError('database', err), latencyMs: Date.now() - start };
  }
}

async function checkAI(): Promise<ServiceCheck> {
  if (!process.env.ANTHROPIC_API_KEY) {
    return { name: 'ai', status: 'degraded', error: 'ANTHROPIC_API_KEY not configured — AI features disabled' };
  }
  const start = Date.now();
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Anthropic = require('@anthropic-ai/sdk');
    const client = new Anthropic.default({ apiKey: process.env.ANTHROPIC_API_KEY });
    // Minimal token count check — just validates the key is accepted
    await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1,
      messages: [{ role: 'user', content: 'ping' }],
    });
    return { name: 'ai', status: 'ok', latencyMs: Date.now() - start };
  } catch (err) {
    return { name: 'ai', status: 'degraded', error: safeError('ai', err), latencyMs: Date.now() - start };
  }
}

async function checkRedis(): Promise<ServiceCheck> {
  if (!process.env.REDIS_URL) return { name: 'redis', status: 'skipped' };
  const start = Date.now();
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { default: IORedis } = require('ioredis');
    const redis = new IORedis(process.env.REDIS_URL, { lazyConnect: true, connectTimeout: 3000 });
    await redis.connect();
    await redis.ping();
    await redis.quit();
    return { name: 'redis', status: 'ok', latencyMs: Date.now() - start };
  } catch (err) {
    return { name: 'redis', status: 'degraded', error: safeError('redis', err), latencyMs: Date.now() - start };
  }
}

export async function GET(): Promise<NextResponse> {
  const start = Date.now();

  const [db, redis, ai] = await Promise.all([checkDatabase(), checkRedis(), checkAI()]);

  const checks: ServiceCheck[] = [
    { name: 'app', status: 'ok', latencyMs: Date.now() - start },
    db,
    redis,
    ai,
  ];

  const overall: ServiceStatus =
    checks.some(c => c.status === 'down')     ? 'down'     :
    checks.some(c => c.status === 'degraded') ? 'degraded' :
    'ok';

  const body = {
    status:  overall,
    version: process.env.npm_package_version ?? '1.0.0',
    env:     process.env.NODE_ENV,
    uptime:  process.uptime(),
    checks,
    timestamp: new Date().toISOString(),
  };

  return NextResponse.json(body, { status: overall === 'down' ? 503 : 200 });
}
