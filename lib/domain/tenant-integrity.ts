import { db } from '@/lib/db';
import type { SessionPayload } from '@/types/auth';
import type { DomainConfig } from './config';

export class TenantIntegrityError extends Error {
  readonly statusCode = 403;

  constructor(message: string) {
    super(message);
    this.name = 'TenantIntegrityError';
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function asUuid(value: unknown): string | null {
  return typeof value === 'string' && UUID_RE.test(value) ? value : null;
}

async function ensureFound(label: string, found: Promise<unknown>): Promise<void> {
  if (!(await found)) {
    throw new TenantIntegrityError(`Forbidden: ${label} is outside the active school context or does not exist`);
  }
}

async function ensureSchoolUser(label: string, schoolId: string, userId: string): Promise<void> {
  await ensureFound(
    label,
    db.schoolUser.findFirst({
      where: { schoolId, userId, isActive: true },
      select: { id: true },
    }),
  );
}

async function ensureUserExists(label: string, userId: string): Promise<void> {
  await ensureFound(
    label,
    db.user.findFirst({
      where: { id: userId, isActive: true },
      select: { id: true },
    }),
  );
}

export async function assertDomainWriteWithinTenant(
  config: DomainConfig,
  session: SessionPayload,
  data: Record<string, unknown>,
): Promise<void> {
  if (!session.schoolId) {
    if (config.key === 'schools' || config.key === 'permissions') return;
    throw new TenantIntegrityError('School context required');
  }

  const schoolId = session.schoolId;
  const explicitSchoolId = asUuid(data.schoolId);
  if (explicitSchoolId && explicitSchoolId !== schoolId) {
    throw new TenantIntegrityError('Forbidden: request attempted to write a different schoolId');
  }

  const courseId = asUuid(data.courseId);
  if (courseId) {
    await ensureFound(
      'courseId',
      db.course.findFirst({ where: { id: courseId, schoolId }, select: { id: true } }),
    );
  }

  const departmentId = asUuid(data.departmentId);
  if (departmentId) {
    await ensureFound(
      'departmentId',
      db.department.findFirst({ where: { id: departmentId, schoolId }, select: { id: true } }),
    );
  }

  const termId = asUuid(data.termId);
  if (termId) {
    await ensureFound(
      'termId',
      db.academicTerm.findFirst({ where: { id: termId, schoolId }, select: { id: true } }),
    );
  }

  const assignmentId = asUuid(data.assignmentId);
  if (assignmentId) {
    await ensureFound(
      'assignmentId',
      db.assignment.findFirst({ where: { id: assignmentId, course: { schoolId } }, select: { id: true } }),
    );
  }

  const unitId = asUuid(data.unitId);
  if (unitId) {
    await ensureFound(
      'unitId',
      db.courseUnit.findFirst({ where: { id: unitId, course: { schoolId } }, select: { id: true } }),
    );
  }

  const contentId = asUuid(data.contentId);
  if (contentId) {
    await ensureFound(
      'contentId',
      db.contentItem.findFirst({ where: { id: contentId, unit: { course: { schoolId } } }, select: { id: true } }),
    );
  }

  const submissionId = asUuid(data.submissionId);
  if (submissionId) {
    await ensureFound(
      'submissionId',
      db.submission.findFirst({ where: { id: submissionId, assignment: { course: { schoolId } } }, select: { id: true } }),
    );
  }

  const videoSessionId = asUuid(data.sessionId);
  if (videoSessionId && config.key === 'videoAttendanceLogs') {
    await ensureFound(
      'sessionId',
      db.videoSession.findFirst({ where: { id: videoSessionId, schoolId }, select: { id: true } }),
    );
  }

  const threadId = asUuid(data.threadId);
  if (threadId) {
    const delegate = config.key.startsWith('discussion') ? db.discussionThread : db.messageThread;
    await ensureFound('threadId', delegate.findFirst({ where: { id: threadId, schoolId }, select: { id: true } }));
  }

  const replyId = asUuid(data.replyId);
  if (replyId) {
    await ensureFound(
      'replyId',
      db.discussionReply.findFirst({ where: { id: replyId, thread: { schoolId } }, select: { id: true } }),
    );
  }

  const templateId = asUuid(data.templateId);
  if (templateId) {
    await ensureFound(
      'templateId',
      db.writingTemplate.findFirst({ where: { id: templateId, OR: [{ schoolId }, { schoolId: null }] }, select: { id: true } }),
    );
  }

  const integrationId = asUuid(data.integrationId);
  if (integrationId) {
    await ensureFound(
      'integrationId',
      db.integration.findFirst({ where: { id: integrationId, schoolId }, select: { id: true } }),
    );
  }

  const roleId = asUuid(data.roleId);
  if (roleId) {
    await ensureFound(
      'roleId',
      db.role.findFirst({ where: { id: roleId, OR: [{ schoolId }, { schoolId: null }] }, select: { id: true } }),
    );
  }

  // User-bearing writes are only safe when the referenced person belongs to the
  // active school. schoolUsers is the one exception: it is the relationship that
  // creates the membership, so the referenced user only has to exist.
  const schoolScopedUserFields = [
    'userId',
    'studentId',
    'teacherId',
    'parentId',
    'scorerId',
    'authorId',
    'hostId',
    'addedBy',
    'createdBy',
    'reportedById',
    'ownerId',
  ];

  for (const field of schoolScopedUserFields) {
    const userId = asUuid(data[field]);
    if (!userId) continue;
    if (config.key === 'schoolUsers' && field === 'userId') await ensureUserExists(field, userId);
    else await ensureSchoolUser(field, schoolId, userId);
  }
}
