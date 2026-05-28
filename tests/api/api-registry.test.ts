import { describe, expect, it } from 'vitest';
import { API_REGISTRY } from '@/lib/api/api-registry';

describe('API registry', () => {
  it('has unique keys', () => {
    const keys = API_REGISTRY.map((api) => api.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('every entry uses a valid status', () => {
    const valid = new Set(['real', 'partial', 'mock_only', 'missing', 'deprecated']);
    for (const api of API_REGISTRY) {
      expect(valid.has(api.status)).toBe(true);
    }
  });

  it('real APIs are backed by Prisma or do not need persistence (system/registry routes)', () => {
    for (const api of API_REGISTRY) {
      if (api.status !== 'real') continue;
      if (api.category === 'system') continue;
      expect(api.usesPrisma).toBe(true);
    }
  });

  it('tenant-scoped categories declare tenant scoping', () => {
    const tenantScopedCategories = new Set([
      'course',
      'assignment',
      'submission',
      'grade',
      'attendance',
      'discussion',
      'ai',
      'intelligence',
      'agent',
      'integrity',
      'upload',
      'webhook',
      'integration',
    ]);
    const invalid = API_REGISTRY.filter(
      (api) => tenantScopedCategories.has(api.category) && !api.tenantScoped,
    );
    expect(invalid.map((a) => a.key)).toEqual([]);
  });

  it('every entry has a valid HTTP method', () => {
    const methods = new Set(['GET', 'POST', 'PATCH', 'DELETE']);
    for (const api of API_REGISTRY) {
      expect(methods.has(api.method)).toBe(true);
    }
  });
});
