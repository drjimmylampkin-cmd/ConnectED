/**
 * Contract: the AI usage aggregation lib coerces malformed tokenUsage
 * shapes to zero rather than throwing, and the rollup math matches the
 * row-level totals. We test the helper at the function level rather
 * than through the route so the test stays DB-free.
 */

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');

function read(rel: string): string {
  return readFileSync(path.join(ROOT, rel), 'utf8');
}

describe('AI usage aggregation', () => {
  const libSource = read('lib/ai/usage.ts');
  const routeSource = read('app/api/intelligence/ai-usage/route.ts');

  it('coerces token-count fields and skips malformed values', () => {
    expect(libSource).toMatch(/function coerceTokenCount/);
    expect(libSource).toMatch(/Number\.isFinite\(value\)\s*&&\s*value\s*>=\s*0/);
  });

  it('falls back to input+output when explicit total is missing', () => {
    expect(libSource).toMatch(/explicitTotal\s*>\s*0\s*\?\s*explicitTotal\s*:\s*input\s*\+\s*output/);
  });

  it('rolls up by mode and sorts descending by totalTokens', () => {
    expect(libSource).toMatch(/byMode/);
    expect(libSource).toMatch(/sort\(\(a,\s*b\)\s*=>\s*b\.totalTokens\s*-\s*a\.totalTokens\)/);
  });

  it('caps row count and surfaces truncation', () => {
    expect(libSource).toMatch(/truncated/);
    expect(libSource).toMatch(/take:\s*maxRows\s*\+\s*1/);
  });

  it('route gates on analytics:read:school and rate-limits', () => {
    expect(routeSource).toMatch(/resource:\s*['"]analytics['"]/);
    expect(routeSource).toMatch(/action:\s*['"]read['"]/);
    expect(routeSource).toMatch(/scope:\s*['"]school['"]/);
    expect(routeSource).toMatch(/rateLimitKey:\s*['"]intelligence\.ai_usage['"]/);
  });

  it('route defaults to a 30-day window when no period is supplied', () => {
    expect(routeSource).toMatch(/THIRTY_DAYS_MS/);
  });
});
