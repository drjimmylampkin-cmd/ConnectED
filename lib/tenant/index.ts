/**
 * Tenant utilities — resolve the active school from various sources:
 *   1. x-school-id request header   (injected by Edge middleware from JWT)
 *   2. cxd-school cookie             (set at login)
 *   3. Fallback: null (super-admin cross-school context)
 *
 * Usage in Server Components:
 *   import { getSchoolId, requireSchoolId } from '@/lib/tenant';
 */

import { headers, cookies } from 'next/headers';
import { SCHOOL_COOKIE } from '@/lib/auth/constants';

/** UUID regex for basic validation */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUUID(s: string): boolean {
  return UUID_RE.test(s);
}

/**
 * Read schoolId from request headers (set by Edge middleware) or cookie.
 * Returns null if no valid school context is present.
 */
export async function getSchoolId(): Promise<string | null> {
  // 1. Header (preferred — set by auth middleware from JWT)
  const hStore = await headers();
  const fromHeader = hStore.get('x-school-id');
  if (fromHeader && isValidUUID(fromHeader)) return fromHeader;

  // 2. Cookie fallback (used when called outside of a middleware-guarded route)
  const cStore = await cookies();
  const fromCookie = cStore.get(SCHOOL_COOKIE)?.value;
  if (fromCookie && isValidUUID(fromCookie)) return fromCookie;

  return null;
}

/**
 * Like getSchoolId() but throws if no school context is found.
 * Use in routes that are always tenant-scoped.
 */
export async function requireSchoolId(): Promise<string> {
  const id = await getSchoolId();
  if (!id) throw new TenantError('No active school context');
  return id;
}

/**
 * Synchronous tenant-id resolver against a session payload. Use this in API
 * routes where the session has already been resolved — it's cheaper than
 * reading headers/cookies and does not rely on middleware having injected
 * the x-school-id header.
 */
export function requireSessionSchoolId(session: { schoolId: string | null }): string {
  if (!session.schoolId) throw new TenantError('No active school context');
  return session.schoolId;
}

/**
 * Get the current userId from the x-user-id header (injected by middleware).
 */
export async function getUserId(): Promise<string | null> {
  const hStore = await headers();
  const id = hStore.get('x-user-id');
  return id && isValidUUID(id) ? id : null;
}

/**
 * Get the current user's roles from x-user-roles header (comma-separated).
 */
export async function getUserRoles(): Promise<string[]> {
  const hStore = await headers();
  const raw = hStore.get('x-user-roles') ?? '';
  return raw ? raw.split(',').map(r => r.trim()).filter(Boolean) : [];
}

export class TenantError extends Error {
  readonly statusCode = 403;
  constructor(message: string) {
    super(message);
    this.name = 'TenantError';
  }
}
