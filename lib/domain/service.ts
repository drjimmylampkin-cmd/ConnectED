import { db } from '@/lib/db';
import { assertCan, can, hasRole } from '@/lib/rbac/check';
import type { SessionPayload } from '@/types/auth';
import { getDomainConfig, type DomainConfig } from './config';
import { listQuerySchema } from './schemas';
import { assertDomainWriteWithinTenant } from './tenant-integrity';

export type DomainListQuery = ReturnType<typeof listQuerySchema.parse>;

export class DomainError extends Error {
  constructor(message: string, public readonly statusCode = 400) {
    super(message);
    this.name = 'DomainError';
  }
}

function delegateFor(config: DomainConfig) {
  const delegate = (db as unknown as Record<string, any>)[config.delegate];
  if (!delegate) throw new DomainError(`Domain delegate ${config.delegate} is not configured`, 500);
  return delegate;
}

export function andWhere(...parts: Array<Record<string, unknown> | undefined>): Record<string, unknown> {
  const compact = parts.filter((p): p is Record<string, unknown> => p !== undefined && Object.keys(p).length > 0);
  if (compact.length === 0) return {};
  if (compact.length === 1) return compact[0];
  return { AND: compact };
}

export function tenantWhere(config: DomainConfig, schoolId: string | null): Record<string, unknown> {
  if (!schoolId && config.key !== 'schools' && config.delegate !== 'permission') {
    throw new DomainError('School context required', 400);
  }
  if (!schoolId) return {};
  if (config.tenantWhere) return config.tenantWhere(schoolId);
  if (config.schoolIdField) return { [config.schoolIdField]: schoolId };
  return {};
}

async function linkedStudentIds(parentId: string): Promise<string[]> {
  const links = await db.studentParentMap.findMany({ where: { parentId }, select: { studentId: true } });
  return links.map((link) => link.studentId);
}

export function computeRoleAccessWhere(
  config: DomainConfig,
  session: SessionPayload,
  action: 'read' | 'write',
  parentStudentIds: string[] = [],
): Record<string, unknown> {
  const permissionAction = action === 'read' ? 'read' : 'write';
  if (can(session, config.rbacResource, permissionAction, 'global')) return {};
  const teacherGradeWrite = config.key === 'grades' && action === 'write' && hasRole(session, 'teacher') && !hasRole(session, 'school_admin', 'super_admin');
  if (!teacherGradeWrite && can(session, config.rbacResource, permissionAction, 'school')) return {};

  if (hasRole(session, 'student')) {
    if (config.studentField) return { [config.studentField]: session.sub };
    if (config.ownerField) return { [config.ownerField]: session.sub };
  }

  if (hasRole(session, 'parent')) {
    if (config.parentField) return { [config.parentField]: session.sub };
    if (config.studentField) return { [config.studentField]: { in: parentStudentIds } };
    if (config.ownerField) return { [config.ownerField]: session.sub };
  }

  if (hasRole(session, 'teacher') && config.teacherField) {
    return { [config.teacherField]: session.sub };
  }

  if (config.ownerField) return { [config.ownerField]: session.sub };
  throw new DomainError('Forbidden: no scoped access path for this resource', 403);
}

export async function roleAccessWhere(config: DomainConfig, session: SessionPayload, action: 'read' | 'write'): Promise<Record<string, unknown>> {
  const parentStudentIds = hasRole(session, 'parent') ? await linkedStudentIds(session.sub) : [];
  return computeRoleAccessWhere(config, session, action, parentStudentIds);
}

export function searchWhere(config: DomainConfig, search?: string): Record<string, unknown> {
  if (!search || !config.searchableFields?.length) return {};
  return {
    OR: config.searchableFields.map((field) => ({ [field]: { contains: search, mode: 'insensitive' } })),
  };
}

export function filterWhere(config: DomainConfig, query: Record<string, unknown>): Record<string, unknown> {
  const reserved = new Set(['page', 'limit', 'search', 'sortBy', 'sortDir', 'includeDeleted']);
  const filters: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(query)) {
    if (reserved.has(key) || value === undefined || value === null || value === '') continue;
    if (key === config.schoolIdField || key === 'schoolId') continue;
    filters[key] = value;
  }
  if (!query.includeDeleted) {
    filters.isDeleted = undefined;
  }
  return filters;
}

export async function auditDomainAction(input: {
  session: SessionPayload;
  config: DomainConfig;
  action: string;
  targetId?: string | null;
  before?: unknown;
  after?: unknown;
  request?: Request;
}) {
  await db.auditLog.create({
    data: {
      schoolId: input.session.schoolId,
      actorId: input.session.sub,
      targetId: input.targetId ?? null,
      resource: input.config.key,
      action: input.action,
      diff: { before: input.before ?? null, after: input.after ?? null },
      ipAddress: input.request?.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null,
      userAgent: input.request?.headers.get('user-agent') ?? null,
    },
  });
}

export async function listDomainRecords(resource: string, session: SessionPayload, rawQuery: URLSearchParams | Record<string, unknown>) {
  const config = getDomainConfig(resource);
  if (!config) throw new DomainError('Unknown domain resource', 404);
  assertCan(session, config.rbacResource, 'read', config.readScope ?? 'school');

  const query = rawQuery instanceof URLSearchParams
    ? Object.fromEntries(rawQuery.entries())
    : rawQuery;
  const parsed = listQuerySchema.parse(query);
  const where = andWhere(
    tenantWhere(config, session.schoolId),
    await roleAccessWhere(config, session, 'read'),
    searchWhere(config, parsed.search),
    filterWhere(config, parsed),
  );
  const delegate = delegateFor(config);
  const orderBy = { [parsed.sortBy ?? config.defaultSort ?? 'createdAt']: parsed.sortDir };
  const skip = (parsed.page - 1) * parsed.limit;
  const [items, total] = await Promise.all([
    delegate.findMany({ where, orderBy, skip, take: parsed.limit }),
    delegate.count({ where }),
  ]);
  return { items, total, page: parsed.page, limit: parsed.limit, hasMore: skip + items.length < total };
}

export async function getDomainRecord(resource: string, id: string, session: SessionPayload) {
  const config = getDomainConfig(resource);
  if (!config) throw new DomainError('Unknown domain resource', 404);
  assertCan(session, config.rbacResource, 'read', config.readScope ?? 'school');
  const where = andWhere({ id }, tenantWhere(config, session.schoolId), await roleAccessWhere(config, session, 'read'));
  const item = await delegateFor(config).findFirst({ where });
  if (!item) throw new DomainError('Record not found', 404);
  return item;
}


export function teacherCourseAssignmentWhere(teacherId: string, courseId: string, schoolId: string): Record<string, unknown> {
  return { teacherId, courseId, course: { schoolId } };
}

async function assertTeacherCanGradeCourse(session: SessionPayload, courseId: string): Promise<void> {
  if (!hasRole(session, 'teacher') || hasRole(session, 'school_admin', 'super_admin')) return;
  if (!session.schoolId) throw new DomainError('School context required', 400);
  const assignment = await db.teacherCourseMap.findFirst({
    where: teacherCourseAssignmentWhere(session.sub, courseId, session.schoolId),
    select: { id: true },
  });
  if (!assignment) throw new DomainError('Forbidden: teacher is not assigned to this course', 403);
}

export async function createDomainRecord(resource: string, session: SessionPayload, body: unknown, request?: Request) {
  const config = getDomainConfig(resource);
  if (!config) throw new DomainError('Unknown domain resource', 404);
  assertCan(session, config.rbacResource, 'write', config.writeScope ?? 'school');
  const parsed = config.createSchema.parse(body) as Record<string, unknown>;
  await assertDomainWriteWithinTenant(config, session, parsed);
  if (config.key === 'grades' && typeof parsed.courseId === 'string') {
    await assertTeacherCanGradeCourse(session, parsed.courseId);
    if (hasRole(session, 'teacher')) parsed.scorerId = session.sub;
  }

  await assertDomainWriteWithinTenant(config, session, parsed);

  const data = config.injectSchoolId && config.schoolIdField
    ? { ...parsed, [config.schoolIdField]: session.schoolId }
    : parsed;
  const created = await delegateFor(config).create({ data });
  await auditDomainAction({ session, config, action: 'create', targetId: created.id, after: created, request });
  return created;
}

export async function updateDomainRecord(resource: string, id: string, session: SessionPayload, body: unknown, request?: Request) {
  const config = getDomainConfig(resource);
  if (!config) throw new DomainError('Unknown domain resource', 404);
  assertCan(session, config.rbacResource, 'write', config.writeScope ?? 'school');
  const before = await getDomainRecord(resource, id, session);
  const parsed = (config.updateSchema ?? config.createSchema).parse(body) as Record<string, unknown>;
  delete parsed.schoolId;
  await assertDomainWriteWithinTenant(config, session, parsed);
  if (config.key === 'grades') {
    const courseId = typeof parsed.courseId === 'string' ? parsed.courseId : (before as { courseId?: string }).courseId;
    if (courseId) await assertTeacherCanGradeCourse(session, courseId);
    if (hasRole(session, 'teacher')) parsed.scorerId = session.sub;
  }

  await assertDomainWriteWithinTenant(config, session, parsed);

  const updated = await delegateFor(config).update({ where: { id }, data: parsed });
  await auditDomainAction({ session, config, action: 'update', targetId: id, before, after: updated, request });
  return updated;
}

export async function deleteDomainRecord(resource: string, id: string, session: SessionPayload, request?: Request) {
  const config = getDomainConfig(resource);
  if (!config) throw new DomainError('Unknown domain resource', 404);
  assertCan(session, config.rbacResource, 'delete', config.writeScope ?? 'school');
  const before = await getDomainRecord(resource, id, session);
  const delegate = delegateFor(config);
  const deleted = Object.prototype.hasOwnProperty.call(before, 'isDeleted')
    ? await delegate.update({ where: { id }, data: { isDeleted: true } })
    : await delegate.delete({ where: { id } });
  await auditDomainAction({ session, config, action: 'delete', targetId: id, before, after: deleted, request });
  return deleted;
}
