import { describe, expect, it } from 'vitest';
import {
  PRODUCTION_READINESS_CHECKS,
  getReadinessScore,
} from '@/lib/system/production-readiness-registry';

describe('production readiness registry', () => {
  it('has unique keys', () => {
    const keys = PRODUCTION_READINESS_CHECKS.map((item) => item.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('every check uses a valid status', () => {
    const valid = new Set(['pass', 'partial', 'fail', 'not_applicable']);
    for (const check of PRODUCTION_READINESS_CHECKS) {
      expect(valid.has(check.status)).toBe(true);
    }
  });

  it('every check has evidence and gaps arrays', () => {
    for (const check of PRODUCTION_READINESS_CHECKS) {
      expect(Array.isArray(check.evidence)).toBe(true);
      expect(Array.isArray(check.gaps)).toBe(true);
    }
  });

  it('score is between 0 and maxScore inclusive', () => {
    for (const check of PRODUCTION_READINESS_CHECKS) {
      expect(check.score).toBeGreaterThanOrEqual(0);
      expect(check.score).toBeLessThanOrEqual(check.maxScore);
      expect(check.maxScore).toBeGreaterThan(0);
    }
  });

  it('pass-status checks have no remaining gaps', () => {
    for (const check of PRODUCTION_READINESS_CHECKS) {
      if (check.status === 'pass') {
        expect(check.gaps).toEqual([]);
      }
    }
  });

  it('getReadinessScore returns coherent totals', () => {
    const summary = getReadinessScore();
    const expectedMax = PRODUCTION_READINESS_CHECKS.reduce(
      (sum, item) => sum + item.maxScore,
      0,
    );
    const expectedScore = PRODUCTION_READINESS_CHECKS.reduce(
      (sum, item) => sum + item.score,
      0,
    );
    expect(summary.maxScore).toBe(expectedMax);
    expect(summary.score).toBe(expectedScore);
    expect(summary.percent).toBe(Math.round((expectedScore / expectedMax) * 100));
  });

  it('blockingChecks lists every required check that is not yet pass', () => {
    const summary = getReadinessScore();
    const expected = PRODUCTION_READINESS_CHECKS.filter(
      (item) => item.requiredForProduction && item.status !== 'pass',
    ).map((item) => item.key);
    expect(summary.blockingChecks).toEqual(expected);
    expect(summary.productionReady).toBe(expected.length === 0);
  });
});
