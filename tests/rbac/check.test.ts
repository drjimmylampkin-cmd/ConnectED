import { describe, it, expect } from 'vitest';
import { can, assertCan, hasRole, AuthorizationError } from '@/lib/rbac/check';
import { resolvePermissions } from '@/lib/rbac/permissions';
import type { SessionPayload, Permission } from '@/types/auth';

function session(over: Partial<Pick<SessionPayload, 'roles' | 'permissions'>> = {}) {
  return {
    roles:       (over.roles ?? ['student']) as SessionPayload['roles'],
    permissions: (over.permissions ?? []) as Permission[],
  };
}

describe('rbac.can', () => {
  it('super_admin has global access via resolved permissions', () => {
    // super_admin bypasses via full permission grant in resolvePermissions(),
    // not by role name alone — the can() function is role-agnostic by design.
    const s = session({ roles: ['super_admin'], permissions: resolvePermissions(['super_admin']) });
    expect(can(s, 'user', 'read', 'global')).toBe(true);
    expect(can(s, 'school', 'write', 'global')).toBe(true);
    // global scope also satisfies narrower scopes
    expect(can(s, 'user', 'read', 'school')).toBe(true);
    expect(can(s, 'user', 'read', 'own')).toBe(true);
  });

  it('grants access when permission scope ≥ required scope', () => {
    const s = session({
      permissions: [{ resource: 'course', action: 'read', scope: 'school' }],
    });
    expect(can(s, 'course', 'read', 'own')).toBe(true);     // school satisfies own
    expect(can(s, 'course', 'read', 'school')).toBe(true);  // exact
    expect(can(s, 'course', 'read', 'global')).toBe(false); // school does NOT satisfy global
  });

  it('global permission satisfies own and school', () => {
    const s = session({
      permissions: [{ resource: 'user', action: 'write', scope: 'global' }],
    });
    expect(can(s, 'user', 'write', 'own')).toBe(true);
    expect(can(s, 'user', 'write', 'school')).toBe(true);
    expect(can(s, 'user', 'write', 'global')).toBe(true);
  });

  it('denies when resource or action does not match', () => {
    const s = session({
      permissions: [{ resource: 'course', action: 'read', scope: 'global' }],
    });
    expect(can(s, 'course', 'write', 'own')).toBe(false);
    expect(can(s, 'grade',  'read',  'own')).toBe(false);
  });

  it('denies when permission set is empty (non-super-admin)', () => {
    const s = session({ roles: ['student'], permissions: [] });
    expect(can(s, 'course', 'read', 'own')).toBe(false);
  });
});

describe('rbac.assertCan', () => {
  it('throws AuthorizationError on denial', () => {
    const s = session({ permissions: [] });
    expect(() => assertCan(s, 'course', 'read')).toThrowError(AuthorizationError);
    try {
      assertCan(s, 'course', 'read');
    } catch (e) {
      expect((e as AuthorizationError).statusCode).toBe(403);
    }
  });

  it('returns silently on grant', () => {
    const s = session({
      permissions: [{ resource: 'course', action: 'read', scope: 'own' }],
    });
    expect(() => assertCan(s, 'course', 'read', 'own')).not.toThrow();
  });
});

describe('rbac.hasRole', () => {
  it('matches any of the requested roles', () => {
    const s = session({ roles: ['teacher'] });
    expect(hasRole(s, 'teacher')).toBe(true);
    expect(hasRole(s, 'student', 'teacher')).toBe(true);
    expect(hasRole(s, 'student', 'parent')).toBe(false);
  });
});
