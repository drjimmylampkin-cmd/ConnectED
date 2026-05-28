import { describe, expect, it } from 'vitest';
import { FUNCTION_REGISTRY } from '@/lib/system/function-registry';

describe('function registry', () => {
  it('has unique keys', () => {
    const keys = FUNCTION_REGISTRY.map((f) => f.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('marks tenant-scoped, audited, and production-ready flags explicitly', () => {
    for (const fn of FUNCTION_REGISTRY) {
      expect(typeof fn.tenantScoped).toBe('boolean');
      expect(typeof fn.audited).toBe('boolean');
      expect(typeof fn.asyncCapable).toBe('boolean');
      expect(typeof fn.productionReady).toBe('boolean');
    }
  });

  it('every entry declares title, description, and category', () => {
    for (const fn of FUNCTION_REGISTRY) {
      expect(fn.key).toMatch(/^[a-z][a-z0-9_.-]*$/);
      expect(fn.title.length).toBeGreaterThan(0);
      expect(fn.description.length).toBeGreaterThan(0);
      expect(fn.category.length).toBeGreaterThan(0);
    }
  });

  it('every entry with a required permission has resource, action, and scope', () => {
    for (const fn of FUNCTION_REGISTRY) {
      if (!fn.requiredPermission) continue;
      expect(fn.requiredPermission.resource.length).toBeGreaterThan(0);
      expect(fn.requiredPermission.action.length).toBeGreaterThan(0);
      expect(['own', 'school', 'global']).toContain(fn.requiredPermission.scope);
    }
  });
});
