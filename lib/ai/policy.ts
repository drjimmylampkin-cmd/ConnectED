import type { RoleName, SessionPayload } from '@/types/auth';

export type AIMode =
  | 'tutor'
  | 'study_plan'
  | 'essay_feedback'
  | 'risk_summary'
  | 'grade_suggestion'
  | 'parent_communication';

export type AIPolicyDecision = {
  allowed: boolean;
  reason?: string;
  requireHumanReview: boolean;
  redactStudentPii: boolean;
  maxPromptChars: number;
};

const HIGH_IMPACT_MODES = new Set<AIMode>([
  'risk_summary',
  'grade_suggestion',
  'parent_communication',
]);

function hasAnyRole(session: Pick<SessionPayload, 'roles'>, roles: RoleName[]) {
  return roles.some((role) => session.roles.includes(role));
}

export function evaluateAIPolicy(session: SessionPayload, mode: AIMode): AIPolicyDecision {
  if (process.env.AI_FEATURES_ENABLED === 'false') {
    return {
      allowed: false,
      reason: 'AI features are disabled for this deployment.',
      requireHumanReview: true,
      redactStudentPii: true,
      maxPromptChars: 0,
    };
  }

  if (mode === 'risk_summary' && !hasAnyRole(session, ['teacher', 'counselor', 'school_admin', 'super_admin'])) {
    return {
      allowed: false,
      reason: 'Risk summaries are restricted to educators, counselors, and administrators.',
      requireHumanReview: true,
      redactStudentPii: true,
      maxPromptChars: 0,
    };
  }

  if (mode === 'grade_suggestion' && !hasAnyRole(session, ['teacher', 'school_admin', 'super_admin'])) {
    return {
      allowed: false,
      reason: 'Grade suggestions are restricted to teachers and administrators.',
      requireHumanReview: true,
      redactStudentPii: true,
      maxPromptChars: 0,
    };
  }

  if (hasAnyRole(session, ['student']) && !hasAnyRole(session, ['teacher', 'counselor', 'school_admin', 'super_admin'])) {
    return {
      allowed: mode === 'tutor' || mode === 'study_plan',
      reason: mode === 'tutor' || mode === 'study_plan' ? undefined : 'Students cannot invoke high-impact AI modes.',
      requireHumanReview: false,
      redactStudentPii: true,
      maxPromptChars: 4000,
    };
  }

  return {
    allowed: true,
    requireHumanReview: HIGH_IMPACT_MODES.has(mode),
    redactStudentPii: true,
    maxPromptChars: HIGH_IMPACT_MODES.has(mode) ? 8000 : 5000,
  };
}

export function assertAIPolicy(session: SessionPayload, mode: AIMode): AIPolicyDecision {
  const decision = evaluateAIPolicy(session, mode);
  if (!decision.allowed) {
    const error = new Error(decision.reason ?? 'AI mode is not allowed') as Error & { statusCode?: number };
    error.statusCode = 403;
    throw error;
  }
  return decision;
}
