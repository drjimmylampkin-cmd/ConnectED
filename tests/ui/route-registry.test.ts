import { describe, expect, it } from 'vitest';
import { APP_ROUTES } from '@/lib/ui/route-registry';

const ROLE_AREAS = new Set(['student', 'teacher', 'parent', 'admin', 'ai', 'integrity']);

describe('app route registry', () => {
  it('has unique paths', () => {
    const paths = APP_ROUTES.map((route) => route.path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('all paths begin with "/"', () => {
    const invalid = APP_ROUTES.filter((route) => !route.path.startsWith('/'));
    expect(invalid.map((r) => r.path)).toEqual([]);
  });

  it('protected role-specific routes declare requiredRoles', () => {
    const invalid = APP_ROUTES.filter(
      (route) =>
        route.protected &&
        ROLE_AREAS.has(route.area) &&
        (!route.requiredRoles || route.requiredRoles.length === 0),
    );
    expect(invalid.map((r) => r.path)).toEqual([]);
  });

  it('unprotected routes do not declare requiredRoles', () => {
    const invalid = APP_ROUTES.filter(
      (route) => !route.protected && route.requiredRoles && route.requiredRoles.length > 0,
    );
    expect(invalid.map((r) => r.path)).toEqual([]);
  });
});
