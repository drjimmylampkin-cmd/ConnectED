import type { RoleName, SessionPayload } from '@/types/auth';
import { hasRole } from '@/lib/rbac/check';

export type AIMode =
  | 'tutor'
  | 'study_plan'
  | 'essay_feedback'
  | 'risk_summary'
  | 'grade_suggestion'
  | 'parent_communication';

export class AIPolicyError extends Error {
  constructor(message: string, public readonly statusCode = 403) {
    super(message);
    this.name = 'AIPolicyError';
  }
}

/** Both review field names remain supported for existing callers. */
export interface AIPolicyDecision {
  allowed: boolean;
  reason?: string;
  requiresHumanReview: boolean;
  requireHumanReview: boolean;
  redactStudentPii: boolean;
  maxPromptChars: number;
  allowedRoles: RoleName[];
  dataMinimization: 'strict' | 'standard';
}

type ModePolicy = { roles: RoleName[]; requiresHumanReview: boolean };

const MODE_POLICY: Record<AIMode, ModePolicy> = {
  tutor: { roles: ['student', 'teacher', 'school_admin', 'counselor', 'super_admin'], requiresHumanReview: false },
  study_plan: { roles: ['student', 'teacher', 'school_admin', 'counselor', 'super_admin'], requiresHumanReview: false },
  // Students are restricted to tutor/study-plan by the original student-only gate.
  essay_feedback: { roles: ['teacher', 'school_admin', 'super_admin'], requiresHumanReview: false },
  risk_summary: { roles: ['teacher', 'counselor', 'school_admin', 'super_admin'], requiresHumanReview: true },
  grade_suggestion: { roles: ['teacher', 'school_admin', 'super_admin'], requiresHumanReview: true },
  parent_communication: { roles: ['teacher', 'counselor', 'school_admin', 'super_admin'], requiresHumanReview: true },
};

export function evaluateAIPolicy(
  session: Pick<SessionPayload, 'roles' | 'schoolId'>,
  mode: AIMode,
): AIPolicyDecision {
  // At runtime, external input can still contain an invalid mode. Fail closed.
  const policy = MODE_POLICY[mode];
  if (!policy) {
    throw new AIPolicyError('Unsupported AI mode');
  }

  let reason: string | undefined;
  if (process.env.AI_FEATURES_ENABLED === 'false') {
    reason = 'AI features are disabled for this environment.';
  } else if (!session.schoolId) {
    reason = 'AI features require an active school context.';
  } else if (!hasRole(session, ...policy.roles)) {
    reason = `AI mode ${mode} is restricted to: ${policy.roles.join(', ')}`;
  }

  const allowed = !reason;
  const highImpact = policy.requiresHumanReview;
  const studentOnly = hasRole(session, 'student') &&
    !hasRole(session, 'teacher', 'counselor', 'school_admin', 'super_admin');
  return {
    allowed,
    reason,
    requiresHumanReview: highImpact,
    requireHumanReview: highImpact,
    redactStudentPii: true,
    maxPromptChars: allowed ? (studentOnly ? 4000 : highImpact ? 8000 : 5000) : 0,
    allowedRoles: policy.roles,
    dataMinimization: 'strict',
  };
}

export function assertAIPolicy(
  session: Pick<SessionPayload, 'roles' | 'schoolId'>,
  mode: AIMode,
): AIPolicyDecision {
  const decision = evaluateAIPolicy(session, mode);
  if (!decision.allowed) throw new AIPolicyError(decision.reason ?? 'AI mode is not allowed for this user.');
  return decision;
}

export function aiPolicyMetadata(decision: AIPolicyDecision): Record<string, unknown> {
  return {
    requiresHumanReview: decision.requiresHumanReview,
    dataMinimization: decision.dataMinimization,
    allowedRoles: decision.allowedRoles,
  };
}
