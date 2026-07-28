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
import type { SessionPayload, RoleName } from '@/types/auth';
import { hasRole } from '@/lib/rbac/check';

export type AIMode = 'tutor' | 'study_plan' | 'essay_feedback' | 'risk_summary' | 'grade_suggestion';

export class AIPolicyError extends Error {
  constructor(message: string, public readonly statusCode = 403) {
    super(message);
    this.name = 'AIPolicyError';
  }
}

export interface AIPolicyDecision {
  allowed: boolean;
  reason?: string;
  requiresHumanReview: boolean;
  allowedRoles: RoleName[];
  dataMinimization: 'strict' | 'standard';
}

const MODE_POLICY: Record<AIMode, { roles: RoleName[]; requiresHumanReview: boolean; dataMinimization: 'strict' | 'standard' }> = {
  tutor: { roles: ['student', 'teacher', 'school_admin', 'counselor', 'super_admin'], requiresHumanReview: false, dataMinimization: 'strict' },
  study_plan: { roles: ['student', 'teacher', 'school_admin', 'counselor', 'super_admin'], requiresHumanReview: false, dataMinimization: 'strict' },
  essay_feedback: { roles: ['student', 'teacher', 'school_admin', 'super_admin'], requiresHumanReview: false, dataMinimization: 'strict' },
  risk_summary: { roles: ['teacher', 'counselor', 'school_admin', 'super_admin'], requiresHumanReview: true, dataMinimization: 'strict' },
  grade_suggestion: { roles: ['teacher', 'school_admin', 'super_admin'], requiresHumanReview: true, dataMinimization: 'strict' },
};

export function evaluateAIPolicy(session: Pick<SessionPayload, 'roles' | 'schoolId'>, mode: AIMode): AIPolicyDecision {
  const policy = MODE_POLICY[mode];
  if (process.env.AI_FEATURES_ENABLED === 'false') {
    return { allowed: false, reason: 'AI features are disabled for this environment.', requiresHumanReview: policy.requiresHumanReview, allowedRoles: policy.roles, dataMinimization: policy.dataMinimization };
  }

  if (!session.schoolId) {
    return { allowed: false, reason: 'AI features require an active school context.', requiresHumanReview: policy.requiresHumanReview, allowedRoles: policy.roles, dataMinimization: policy.dataMinimization };
  }

  const roleAllowed = policy.roles.some((role) => hasRole(session, role));
  return {
    allowed: roleAllowed,
    reason: roleAllowed ? undefined : `AI mode ${mode} is restricted to: ${policy.roles.join(', ')}`,
    requiresHumanReview: policy.requiresHumanReview,
    allowedRoles: policy.roles,
    dataMinimization: policy.dataMinimization,
  };
}

export function assertAIPolicy(session: Pick<SessionPayload, 'roles' | 'schoolId'>, mode: AIMode): AIPolicyDecision {
  const decision = evaluateAIPolicy(session, mode);
  if (!decision.allowed) throw new AIPolicyError(decision.reason ?? 'AI mode is not allowed for this user.');
  return decision;
}

export function aiPolicyMetadata(decision: AIPolicyDecision): Record<string, unknown> {
  return { requiresHumanReview: decision.requiresHumanReview, dataMinimization: decision.dataMinimization, allowedRoles: decision.allowedRoles };
}
