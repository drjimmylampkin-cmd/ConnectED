import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');

function read(rel: string): string {
  return readFileSync(path.join(ROOT, rel), 'utf8');
}

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const s = statSync(full);
    if (s.isDirectory()) out.push(...walk(full));
    else if (entry.endsWith('.ts') || entry.endsWith('.tsx')) out.push(full);
  }
  return out;
}

describe('webhook dispatch is DB-backed', () => {
  const routeSource = read('app/api/webhooks/dispatch/route.ts');
  const helperSource = read('lib/webhooks/index.ts');

  it('dispatch route reads from the Webhook table (not a hardcoded array)', () => {
    expect(routeSource).toMatch(/db\.webhook\.findMany|enqueueForEvent/);
  });

  it('helper resolves subscribers via Prisma', () => {
    expect(helperSource).toMatch(/db\.webhook\.findMany/);
    expect(helperSource).toMatch(/db\.webhook\.findFirst/);
  });

  it('queues per-webhook deliveries when REDIS_URL is set', () => {
    expect(routeSource).toMatch(/REDIS_URL/);
    expect(routeSource).toMatch(/enqueueForEvent/);
  });

  it('no module declares a hardcoded WEBHOOKS array', () => {
    const offenders: string[] = [];
    for (const dir of [path.join(ROOT, 'app', 'api'), path.join(ROOT, 'lib')]) {
      for (const file of walk(dir)) {
        const content = readFileSync(file, 'utf8');
        if (/const\s+WEBHOOKS\s*=|let\s+WEBHOOKS\s*=/.test(content)) {
          offenders.push(path.relative(ROOT, file));
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('enforces an internal-secret guard in production', () => {
    expect(routeSource).toMatch(/INTERNAL_WEBHOOK_SECRET/);
    expect(routeSource).toMatch(/process\.env\.NODE_ENV\s*===\s*'production'/);
  });

  it('persists a WebhookDelivery row per attempt with outcome', () => {
    expect(helperSource).toMatch(/db\.webhookDelivery\.create/);
    expect(helperSource).toMatch(/db\.webhookDelivery\.update/);
    expect(helperSource).toMatch(/status:\s*['"]pending['"]/);
    // delivered/failed outcome and deliveredAt are written on completion
    expect(helperSource).toMatch(/['"]delivered['"]/);
    expect(helperSource).toMatch(/['"]failed['"]/);
    expect(helperSource).toMatch(/deliveredAt/);
  });
});
