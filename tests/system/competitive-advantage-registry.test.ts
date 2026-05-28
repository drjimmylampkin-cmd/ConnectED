import { describe, expect, it } from 'vitest';
import { COMPETITIVE_ADVANTAGES } from '@/lib/system/competitive-advantage-registry';

describe('competitive advantage registry', () => {
  it('has unique keys', () => {
    const keys = COMPETITIVE_ADVANTAGES.map((item) => item.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('each advantage maps to routes and proof modules', () => {
    for (const advantage of COMPETITIVE_ADVANTAGES) {
      expect(advantage.capabilityRoutes.length).toBeGreaterThan(0);
      expect(advantage.proofModules.length).toBeGreaterThan(0);
    }
  });

  it('every entry uses a valid moat type, risk, and priority', () => {
    const moats = new Set(['workflow', 'data', 'ai', 'governance', 'integration']);
    const risks = new Set(['low', 'medium', 'high']);
    const priorities = new Set(['P0', 'P1', 'P2']);
    for (const advantage of COMPETITIVE_ADVANTAGES) {
      expect(moats.has(advantage.moatType)).toBe(true);
      expect(risks.has(advantage.productionRisk)).toBe(true);
      expect(priorities.has(advantage.buildPriority)).toBe(true);
    }
  });
});
