import { describe, expect, it } from 'vitest';
import {
  PRODUCTION_READINESS_CHECKS,
  PRODUCTION_READY_PERCENT_THRESHOLD,
  getReadinessByCategory,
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
  });

  it('productionReady requires both requiredPassing and percent >= threshold', () => {
    const summary = getReadinessScore();
    expect(summary.requiredPassing).toBe(summary.blockingChecks.length === 0);
    expect(summary.productionReady).toBe(
      summary.requiredPassing && summary.percent >= PRODUCTION_READY_PERCENT_THRESHOLD,
    );
  });

  it('byCategory rolls up scores and percents per category', () => {
    const byCategory = getReadinessByCategory();
    // Every distinct category in the registry has a rolled-up entry.
    const categories = new Set(PRODUCTION_READINESS_CHECKS.map((c) => c.category));
    for (const category of categories) {
      expect(byCategory[category]).toBeTruthy();
      expect(byCategory[category].percent).toBe(
        Math.round((byCategory[category].score / byCategory[category].maxScore) * 100),
      );
    }
    // Total score across categories equals the registry total.
    const total = Object.values(byCategory).reduce((sum, c) => sum + c.score, 0);
    const expectedTotal = PRODUCTION_READINESS_CHECKS.reduce((sum, c) => sum + c.score, 0);
    expect(total).toBe(expectedTotal);
  });
});
