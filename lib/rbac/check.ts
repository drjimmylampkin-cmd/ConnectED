/**
 * Permission-check utilities.
 *
 * Use these in Server Components, Route Handlers, and Server Actions.
 * The client-side counterparts (hooks) live in lib/rbac/hooks.ts.
 */

import type { SessionPayload, Permission, RoleName, PermissionScope } from '@/types/auth';

// ─── core check ──────────────────────────────────────────────────────────────

/**
 * Returns true if the session includes the requested permission.
 *
 * Scope escalation: a permission with scope "school" also satisfies "own";
 * a permission with scope "global" satisfies both "school" and "own".
 */
export function can(
  session: Pick<SessionPayload, 'roles' | 'permissions'>,
  resource: string,
  action: string,
  scope: PermissionScope = 'own',
): boolean {
  // Do not implicitly bypass authorization based on a role name alone.
  // Even platform admins must carry the explicit permission claim for the
  // requested resource/action/scope in the signed session.

  const SCOPE_RANK: Record<PermissionScope, number> = { own: 0, school: 1, global: 2 };
  const required = SCOPE_RANK[scope];

  return session.permissions.some(
    (p) =>
      p.resource === resource &&
      p.action === action &&
      SCOPE_RANK[p.scope] >= required,
  );
}

/**
 * Throw a 403 AuthorizationError if the session does not have the permission.
 * Convenience wrapper for Route Handlers / Server Actions.
 */
export function assertCan(
  session: Pick<SessionPayload, 'roles' | 'permissions'>,
  resource: string,
  action: string,
  scope: PermissionScope = 'own',
): void {
  if (!can(session, resource, action, scope)) {
    throw new AuthorizationError(`Forbidden: ${resource}:${action}:${scope}`);
  }
}

// ─── role checks ─────────────────────────────────────────────────────────────

export function hasRole(
  session: Pick<SessionPayload, 'roles'>,
  ...roles: RoleName[]
): boolean {
  return roles.some((r) => (session.roles as string[]).includes(r));
}

export function assertRole(
  session: Pick<SessionPayload, 'roles'>,
  ...roles: RoleName[]
): void {
  if (!hasRole(session, ...roles)) {
    throw new AuthorizationError(`Forbidden: requires role ${roles.join(' | ')}`);
  }
}

// ─── multi-permission checks ─────────────────────────────────────────────────

/** All permissions must pass. */
export function canAll(
  session: Pick<SessionPayload, 'roles' | 'permissions'>,
  checks: Array<[string, string, PermissionScope?]>,
): boolean {
  return checks.every(([res, act, scope]) => can(session, res, act, scope));
}

/** At least one permission must pass. */
export function canAny(
  session: Pick<SessionPayload, 'roles' | 'permissions'>,
  checks: Array<[string, string, PermissionScope?]>,
): boolean {
  return checks.some(([res, act, scope]) => can(session, res, act, scope));
}

// ─── error ───────────────────────────────────────────────────────────────────

export class AuthorizationError extends Error {
  readonly statusCode = 403;
  constructor(message: string) {
    super(message);
    this.name = 'AuthorizationError';
  }
}
