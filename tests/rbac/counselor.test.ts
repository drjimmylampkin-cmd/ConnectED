import { describe, it, expect } from 'vitest';
import { ROLE_PERMISSIONS, resolvePermissions } from '@/lib/rbac/permissions';

describe('counselor role permissions', () => {
  it('exists in ROLE_PERMISSIONS', () => {
    expect(ROLE_PERMISSIONS.counselor).toBeDefined();
    expect(Array.isArray(ROLE_PERMISSIONS.counselor)).toBe(true);
    expect(ROLE_PERMISSIONS.counselor.length).toBeGreaterThan(0);
  });

  it('can read student risk + behavior + MTSS data at school scope', () => {
    const perms = resolvePermissions(['counselor']);
    const has = (resource: string, action: string, scope: string) =>
      perms.some(p => p.resource === resource && p.action === action && p.scope === scope);

    expect(has('risk', 'read', 'school')).toBe(true);
    expect(has('behavior', 'read', 'school')).toBe(true);
    expect(has('mtss', 'read', 'school')).toBe(true);
    expect(has('mtss', 'write', 'school')).toBe(true);
    expect(has('audit', 'read', 'school')).toBe(true);
  });

  it('cannot delete users', () => {
    const perms = resolvePermissions(['counselor']);
    const canDeleteUser = perms.some(p => p.resource === 'user' && p.action === 'delete');
    expect(canDeleteUser).toBe(false);
  });

  it('parent has read-only own scope on behavior + MTSS + risk', () => {
    const perms = resolvePermissions(['parent']);
    const has = (resource: string, action: string, scope: string) =>
      perms.some(p => p.resource === resource && p.action === action && p.scope === scope);
    expect(has('behavior', 'read', 'own')).toBe(true);
    expect(has('mtss', 'read', 'own')).toBe(true);
    expect(has('risk', 'read', 'own')).toBe(true);
    expect(has('behavior', 'write', 'school')).toBe(false);
  });
});
