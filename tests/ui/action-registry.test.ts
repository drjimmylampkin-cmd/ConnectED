import { describe, expect, it } from 'vitest';
import { UI_ACTIONS } from '@/lib/ui/action-registry';
import { ROLE_PERMISSIONS } from '@/lib/rbac/permissions';

describe('UI action registry', () => {
  it('has unique action keys', () => {
    const keys = UI_ACTIONS.map((action) => action.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('every production action declares a route (CLIENT_NAV) or api (otherwise)', () => {
    const invalid = UI_ACTIONS.filter((action) => {
      if (!action.productionReady) return false;
      if (action.method === 'CLIENT_NAV') return !action.route;
      return !action.api;
    });
    expect(invalid.map((a) => a.key)).toEqual([]);
  });

  it('CLIENT_NAV actions do not set api, and non-CLIENT_NAV actions do not set route', () => {
    const invalid = UI_ACTIONS.filter(
      (action) =>
        (action.method === 'CLIENT_NAV' && action.api) ||
        (action.method !== 'CLIENT_NAV' && action.route),
    );
    expect(invalid.map((a) => a.key)).toEqual([]);
  });

  it('non-production actions declare a disabledReason', () => {
    const invalid = UI_ACTIONS.filter((action) => !action.productionReady && !action.disabledReason);
    expect(invalid.map((a) => a.key)).toEqual([]);
  });

  it('every required permission resource is granted to at least one role', () => {
    const knownResources = new Set(
      Object.values(ROLE_PERMISSIONS)
        .flat()
        .map((p) => p.resource),
    );
    const unknown: string[] = [];
    for (const action of UI_ACTIONS) {
      const perm = action.requiredPermission;
      if (!perm) continue;
      if (!knownResources.has(perm.resource)) unknown.push(`${action.key}:${perm.resource}`);
    }
    expect(unknown).toEqual([]);
  });
});
