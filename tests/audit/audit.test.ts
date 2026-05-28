import { describe, it, expect, beforeEach, vi } from 'vitest';

const auditLogCreate = vi.fn(async (_args: unknown) => ({ id: 'log-1' }));
const auditLogFindMany = vi.fn(async (_args: unknown) => [] as Array<Record<string, unknown>>);

vi.mock('@/lib/db', () => ({
  db: {
    auditLog: {
      create: (args: unknown) => auditLogCreate(args),
      findMany: (args: unknown) => auditLogFindMany(args),
    },
  },
}));

import { writeAuditLog, getAuditTrail } from '@/lib/audit';

describe('audit logging — FERPA access trail', () => {
  beforeEach(() => {
    auditLogCreate.mockClear();
    auditLogFindMany.mockClear();
  });

  it('records actor, target, and resource for student-data reads', async () => {
    await writeAuditLog({
      schoolId: 'school-1',
      actorId: 'teacher-1',
      targetId: 'student-1',
      resource: 'student_dashboard',
      action: 'read',
    });

    expect(auditLogCreate).toHaveBeenCalledTimes(1);
    const arg = auditLogCreate.mock.calls[0][0] as { data: Record<string, unknown> };
    expect(arg.data).toMatchObject({
      schoolId: 'school-1',
      actorId: 'teacher-1',
      targetId: 'student-1',
      resource: 'student_dashboard',
      action: 'read',
    });
  });

  it('extracts ip and user-agent from a Request object', async () => {
    const req = new Request('https://example.test/x', {
      headers: {
        'x-forwarded-for': '203.0.113.5, 10.0.0.1',
        'user-agent': 'test-agent/1.0',
      },
    });
    await writeAuditLog({
      schoolId: 'school-1',
      actorId: 'teacher-1',
      targetId: 'student-1',
      resource: 'risk_score',
      action: 'compute',
      request: req,
    });

    const arg = auditLogCreate.mock.calls[0][0] as { data: { ipAddress?: string; userAgent?: string } };
    expect(arg.data.ipAddress).toBe('203.0.113.5');
    expect(arg.data.userAgent).toBe('test-agent/1.0');
  });

  it('swallows DB errors so audit failures never break the request', async () => {
    auditLogCreate.mockRejectedValueOnce(new Error('db down'));
    await expect(writeAuditLog({
      schoolId: 'school-1', actorId: 'a', targetId: 't', resource: 'x', action: 'read',
    })).resolves.toBeUndefined();
  });

  it('queries the audit trail with school + target filters', async () => {
    await getAuditTrail({ schoolId: 'school-1', targetId: 'student-1', limit: 50 });
    const arg = auditLogFindMany.mock.calls[0][0] as { where: Record<string, unknown>; take: number };
    expect(arg.where).toMatchObject({ schoolId: 'school-1', targetId: 'student-1' });
    expect(arg.take).toBe(50);
  });

  it('caps audit trail page size at 500', async () => {
    await getAuditTrail({ schoolId: 'school-1', limit: 9999 });
    const arg = auditLogFindMany.mock.calls[0][0] as { take: number };
    expect(arg.take).toBe(500);
  });
});
