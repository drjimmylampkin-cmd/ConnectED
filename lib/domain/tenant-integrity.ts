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

function asUuid(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRe.test(value) ? value : null;
}

type FKSpec = {
  field: string;
  delegate: string;
  schoolIdPath: string;
};

const FK_SPECS: FKSpec[] = [
  { field: 'courseId', delegate: 'course', schoolIdPath: 'schoolId' },
  { field: 'departmentId', delegate: 'department', schoolIdPath: 'schoolId' },
  { field: 'termId', delegate: 'academicTerm', schoolIdPath: 'schoolId' },
  { field: 'assignmentId', delegate: 'assignment', schoolIdPath: 'course.schoolId' },
  { field: 'unitId', delegate: 'courseUnit', schoolIdPath: 'course.schoolId' },
  { field: 'contentId', delegate: 'contentItem', schoolIdPath: 'unit.course.schoolId' },
  { field: 'submissionId', delegate: 'submission', schoolIdPath: 'assignment.course.schoolId' },
  { field: 'sessionId', delegate: 'videoSession', schoolIdPath: 'schoolId' },
  { field: 'threadId', delegate: 'discussionThread', schoolIdPath: 'schoolId' },
  { field: 'messageThreadId', delegate: 'messageThread', schoolIdPath: 'schoolId' },
  { field: 'replyId', delegate: 'discussionReply', schoolIdPath: 'thread.schoolId' },
  { field: 'templateId', delegate: 'writingTemplate', schoolIdPath: 'schoolId' },
  { field: 'integrationId', delegate: 'integration', schoolIdPath: 'schoolId' },
  { field: 'roleId', delegate: 'role', schoolIdPath: 'schoolId' },
];

function buildSelect(schoolIdPath: string): Record<string, unknown> {
  const parts = schoolIdPath.split('.');
  if (parts.length === 1) return { [parts[0]]: true };

  let current: Record<string, unknown> = { [parts[parts.length - 1]]: true };
  for (let i = parts.length - 2; i >= 0; i--) {
    current = { [parts[i]]: { select: current } };
  }
  return current;
}

function extractSchoolId(obj: unknown, schoolIdPath: string): string | null {
  const parts = schoolIdPath.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== 'object') return null;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' ? current : null;
}

const schoolScopedUserFields = [
  'headUserId',
  'userId',
  'studentId',
  'teacherId',
  'parentId',
  'counselorId',
  'scorerId',
  'authorId',
  'hostId',
  'addedBy',
  'createdBy',
  'reporterId',
  'reportedById',
  'recordedBy',
  'reviewedBy',
  'ownerId',
];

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

  for (const spec of FK_SPECS) {
    const fkValue = asUuid(data[spec.field]);
    if (!fkValue) continue;

    const delegate = (db as unknown as Record<string, { findFirst: (args: unknown) => Promise<unknown> }>)[spec.delegate];
    if (!delegate) continue;

    const where: Record<string, unknown> = { id: fkValue };
    const pathParts = spec.schoolIdPath.split('.');

    if (pathParts.length === 1) {
      where[pathParts[0]] = schoolId;
    }

    const record = await delegate.findFirst({
      where: pathParts.length === 1 ? where : { id: fkValue },
      select: { id: true, ...buildSelect(spec.schoolIdPath) },
    });

    if (!record) {
      throw new TenantIntegrityError(`Forbidden: ${spec.field} does not belong to the active school`);
    }

    if (pathParts.length > 1) {
      const recordSchoolId = extractSchoolId(record, spec.schoolIdPath);
      if (recordSchoolId !== schoolId) {
        throw new TenantIntegrityError(`Forbidden: ${spec.field} does not belong to the active school`);
      }
    }
  }

  for (const field of schoolScopedUserFields) {
    const userIdValue = asUuid(data[field]);
    if (!userIdValue) continue;

    const membership = await db.schoolUser.findFirst({
      where: { schoolId, userId: userIdValue },
      select: { id: true },
    });

    if (!membership) {
      throw new TenantIntegrityError(`Forbidden: ${field} user is not a member of the active school`);
    }
  }
}
