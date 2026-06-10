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
