import { describe, expect, it } from 'vitest';
import { rankRecommendations } from '@/lib/intelligence/recommendation-engine';
import type { Insight } from '@/lib/intelligence/insight-types';

describe('recommendation engine', () => {
  it('ranks high priority actions first', () => {
    const insight: Insight = {
      type: 'test',
      title: 'Test',
      summary: 'Test',
      severity: 'warning',
      confidence: 0.9,
      evidence: [],
      recommendedActions: [
        { label: 'Low', actionType: 'review', priority: 'low' },
        { label: 'High', actionType: 'review', priority: 'high' },
      ],
    };

    const result = rankRecommendations({ insights: [insight] });

    expect(result.actions[0].label).toBe('High');
    expect(result.actions).toHaveLength(2);
  });

  it('summarizes an empty insight set', () => {
    const result = rankRecommendations({ insights: [] });
    expect(result.actions).toHaveLength(0);
    expect(result.summary).toMatch(/no high-priority/i);
  });
});
