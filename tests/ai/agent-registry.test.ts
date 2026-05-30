import { describe, expect, it } from 'vitest';
import {
  AGENT_KEYS,
  AGENT_REGISTRY,
  DEFAULT_AGENT_RATE_LIMIT,
  getAgentRateLimit,
  type AgentKey,
} from '@/lib/ai/agent-registry';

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

  it('AGENT_KEYS lists every registered agent', () => {
    expect([...AGENT_KEYS].sort()).toEqual(Object.keys(AGENT_REGISTRY).sort());
  });

  it('every agent has a positive, sensible rateLimit (explicit or default)', () => {
    for (const agent of Object.values(AGENT_REGISTRY)) {
      const limit = getAgentRateLimit(agent);
      expect(limit.max).toBeGreaterThan(0);
      expect(limit.max).toBeLessThanOrEqual(10_000);
      expect(limit.windowSec).toBeGreaterThan(0);
      expect(limit.windowSec).toBeLessThanOrEqual(86_400);
    }
  });

  it('LLM-backed agents have a tighter rate limit than the default', () => {
    const llmBacked: AgentKey[] = ['parent-communication-drafter'];
    for (const key of llmBacked) {
      const limit = getAgentRateLimit(AGENT_REGISTRY[key]);
      expect(limit.max).toBeLessThan(DEFAULT_AGENT_RATE_LIMIT.max);
    }
  });
});
