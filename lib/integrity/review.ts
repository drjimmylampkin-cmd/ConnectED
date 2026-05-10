import type { SessionPayload } from '@/types/auth';

export function buildAIReviewAuditData(input: {
  session: SessionPayload;
  reportId: string;
  studentId: string;
  before: unknown;
  after: unknown;
  ipAddress?: string | null;
  userAgent?: string | null;
}) {
  return {
    schoolId: input.session.schoolId,
    actorId: input.session.sub,
    targetId: input.studentId,
    resource: 'ai_detection_report',
    action: 'review',
    diff: { before: input.before, after: input.after, reportId: input.reportId },
    ipAddress: input.ipAddress ?? null,
    userAgent: input.userAgent ?? null,
  };
}
