import { describe, expect, it } from 'vitest';
import { domainConfigs } from '@/lib/domain/config';
import { ROLE_PERMISSIONS } from '@/lib/rbac/permissions';

describe('domain RBAC consistency', () => {
  it('every domain rbacResource has at least one permission', () => {
    const knownResources = new Set(
      Object.values(ROLE_PERMISSIONS)
        .flat()
        .map((permission) => permission.resource),
    );

    const missing = [
      ...new Set(
        Object.values(domainConfigs)
          .map((config) => config.rbacResource)
          .filter((resource) => !knownResources.has(resource)),
      ),
    ];

    expect(missing).toEqual([]);
  });
});
