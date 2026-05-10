import { describe, it, expect } from 'vitest';
import { requireSessionSchoolId, TenantError } from '@/lib/tenant';

describe('tenant.requireSessionSchoolId', () => {
  it('returns the schoolId when present', () => {
    expect(requireSessionSchoolId({ schoolId: '00000000-0000-0000-0000-000000000099' }))
      .toBe('00000000-0000-0000-0000-000000000099');
  });

  it('throws TenantError with status 403 when schoolId is null', () => {
    try {
      requireSessionSchoolId({ schoolId: null });
      throw new Error('should have thrown');
    } catch (e) {
      expect(e).toBeInstanceOf(TenantError);
      expect((e as TenantError).statusCode).toBe(403);
    }
  });
});
