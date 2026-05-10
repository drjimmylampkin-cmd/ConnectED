import type { SessionPayload } from '@/types/auth';

export class TenantResolutionError extends Error {
  statusCode = 400;
  constructor(message = 'School context required') {
    super(message);
    this.name = 'TenantResolutionError';
  }
}

export function requireSchoolContext(session: Pick<SessionPayload, 'schoolId'>, resource = 'school-scoped data'): string {
  if (!session.schoolId) throw new TenantResolutionError(`School context required for ${resource}`);
  return session.schoolId;
}

export function assertSameSchool(session: Pick<SessionPayload, 'schoolId'>, record: { schoolId?: string | null }, resource = 'record'): void {
  const schoolId = requireSchoolContext(session, resource);
  if (record.schoolId !== schoolId) {
    const err = new TenantResolutionError(`Cross-school access blocked for ${resource}`);
    err.statusCode = 403;
    throw err;
  }
}
