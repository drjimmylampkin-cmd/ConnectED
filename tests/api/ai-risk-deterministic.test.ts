import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');

function read(rel: string): string {
  return readFileSync(path.join(ROOT, rel), 'utf8');
}

describe('/api/ai/risk is DB-backed and deterministic-first', () => {
  const routeSource = read('app/api/ai/risk/route.ts');
  const engineSource = read('lib/risk/index.ts');

  it('pulls signals from the DB via computeRiskSignals (not caller input)', () => {
    expect(routeSource).toMatch(/computeRiskSignals\s*\(/);
    expect(engineSource).toMatch(/db\.attendanceRecord|db\.submission|db\.analyticsEvent/);
  });

  it('scores risk deterministically (LLM does not compute risk)', () => {
    expect(routeSource).toMatch(/scoreRisk\s*\(/);
    expect(engineSource).toMatch(/export function scoreRisk/);
  });

  it('persists a RiskScore row when possible', () => {
    expect(routeSource).toMatch(/db\.riskScore\.create/);
    expect(routeSource).toMatch(/modelVersion:\s*MODEL_VERSION/);
  });

  it('validates the request body with Zod', () => {
    expect(routeSource).toMatch(/z\.object\(/);
    expect(routeSource).toMatch(/bodySchema\.parse/);
  });

  it('confirms the target student belongs to the caller school before reading data', () => {
    expect(routeSource).toMatch(/db\.schoolUser\.findFirst/);
  });

  it('rate-limits and audits the risk computation', () => {
    expect(routeSource).toMatch(/rateLimit\s*\(\s*['"]ai\.risk['"]/);
    expect(routeSource).toMatch(/writeAuditLog\s*\(/);
  });

  it('does not accept caller-supplied authoritative risk numbers', () => {
    expect(routeSource).not.toMatch(/factors:\s*body\./);
    expect(routeSource).not.toMatch(/score:\s*body\./);
  });
});
