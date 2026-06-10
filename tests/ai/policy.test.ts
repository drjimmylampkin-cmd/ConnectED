import { afterEach, describe, expect, it } from 'vitest';
import { assertAIPolicy, evaluateAIPolicy, AIPolicyError } from '@/lib/ai/policy';
import type { SessionPayload } from '@/types/auth';

function session(overrides: Partial<SessionPayload> = {}): SessionPayload {
  return {
    sub: '00000000-0000-0000-0000-000000000001',
    userId: '00000000-0000-0000-0000-000000000001',
    jti: '00000000-0000-0000-0000-000000000002',
    email: 'user@example.edu',
    firstName: 'User',
    lastName: 'Example',
    roles: ['student'],
    permissions: [],
    schoolId: '00000000-0000-0000-0000-000000000099',
    iat: 1,
    exp: 2,
    ...overrides,
  };
}

afterEach(() => {
  delete process.env.AI_FEATURES_ENABLED;
});

describe('AI policy', () => {
  it('allows tutor and study plan for students in a school context', () => {
    expect(evaluateAIPolicy(session({ roles: ['student'] }), 'tutor').allowed).toBe(true);
    expect(evaluateAIPolicy(session({ roles: ['student'] }), 'study_plan').allowed).toBe(true);
  });

  it('blocks high-impact risk summaries for student and parent roles', () => {
    expect(evaluateAIPolicy(session({ roles: ['student'] }), 'risk_summary').allowed).toBe(false);
    expect(evaluateAIPolicy(session({ roles: ['parent'] }), 'risk_summary').allowed).toBe(false);
  });

  it('allows risk summaries for educator and admin roles and flags human review', () => {
    const decision = evaluateAIPolicy(session({ roles: ['counselor'] }), 'risk_summary');
    expect(decision.allowed).toBe(true);
    expect(decision.requiresHumanReview).toBe(true);
  });

  it('rejects AI use without a school context', () => {
    expect(() => assertAIPolicy(session({ schoolId: null }), 'tutor')).toThrow(AIPolicyError);
  });

  it('honors the global AI_FEATURES_ENABLED=false kill switch', () => {
    process.env.AI_FEATURES_ENABLED = 'false';
    expect(evaluateAIPolicy(session({ roles: ['teacher'] }), 'tutor').allowed).toBe(false);
  });
});
