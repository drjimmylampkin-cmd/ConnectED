import { describe, expect, it } from 'vitest';
import { AGENT_REGISTRY } from '@/lib/ai/agent-registry';

describe('agent registry', () => {
  it('has unique agent keys', () => {
    const keys = Object.keys(AGENT_REGISTRY);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('every agent has required permissions and tools', () => {
    for (const agent of Object.values(AGENT_REGISTRY)) {
      expect(agent.requiredPermission.resource).toBeTruthy();
      expect(agent.requiredPermission.action).toBeTruthy();
      expect(agent.allowedTools.length).toBeGreaterThan(0);
    }
  });

  it('defaults agents to governed autonomy (never execute_with_approval by default)', () => {
    const valid = new Set(['off', 'assistive', 'recommend', 'execute_with_approval']);
    for (const agent of Object.values(AGENT_REGISTRY)) {
      expect(valid.has(agent.autonomyDefault)).toBe(true);
      expect(agent.autonomyDefault).not.toBe('execute_with_approval');
    }
  });

  it('every agent has a competitive advantage statement', () => {
    for (const agent of Object.values(AGENT_REGISTRY)) {
      expect(typeof agent.competitiveAdvantage).toBe('string');
      expect(agent.competitiveAdvantage.length).toBeGreaterThan(0);
    }
  });

  it('agent.key matches its registry slot', () => {
    for (const [slot, agent] of Object.entries(AGENT_REGISTRY)) {
      expect(agent.key).toBe(slot);
    }
  });
});
