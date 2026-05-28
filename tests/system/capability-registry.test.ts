import { describe, expect, it } from 'vitest';
import { CAPABILITY_REGISTRY } from '@/lib/system/capability-registry';
import { ROLE_PERMISSIONS } from '@/lib/rbac/permissions';

describe('capability registry', () => {
  it('has unique keys', () => {
    const keys = CAPABILITY_REGISTRY.map((capability) => capability.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('declares production safety fields for every capability', () => {
    for (const capability of CAPABILITY_REGISTRY) {
      expect(typeof capability.tenantScoped).toBe('boolean');
      expect(typeof capability.audited).toBe('boolean');
      expect(typeof capability.asyncCapable).toBe('boolean');
      expect(typeof capability.requiresExternalProvider).toBe('boolean');
      expect(Array.isArray(capability.productionReadinessNotes)).toBe(true);
      expect(Array.isArray(capability.routes)).toBe(true);
      expect(Array.isArray(capability.modules)).toBe(true);
    }
  });

  it('every entry uses a valid status', () => {
    const valid = new Set(['implemented', 'partial', 'missing', 'disabled', 'deprecated']);
    for (const capability of CAPABILITY_REGISTRY) {
      expect(valid.has(capability.status)).toBe(true);
    }
  });

  it('every required permission resource (except dynamic) is granted to at least one role', () => {
    const knownResources = new Set(
      Object.values(ROLE_PERMISSIONS)
        .flat()
        .map((p) => p.resource),
    );
    const unknown: string[] = [];
    for (const capability of CAPABILITY_REGISTRY) {
      for (const perm of capability.requiredPermissions) {
        if (perm.resource === 'dynamic') continue;
        if (!knownResources.has(perm.resource)) unknown.push(`${capability.key}:${perm.resource}`);
      }
    }
    expect(unknown).toEqual([]);
  });
});
