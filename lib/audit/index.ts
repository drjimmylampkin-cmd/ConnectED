/**
 * Audit logging helper — FERPA-compliant access logs for student data.
 *
 * Every read or write to a student record by a non-self actor MUST be
 * audited per FERPA (34 CFR 99.32). This helper centralises the write
 * so route handlers don't repeat boilerplate, and ensures failures are
 * logged but never block the request.
 *
 * Records are persisted to AuditLog (Prisma model) with:
 *   - schoolId  → tenant scope
 *   - actorId   → who accessed
 *   - targetId  → which student / user
 *   - resource  → e.g. "student_dashboard", "risk_score", "grade"
 *   - action    → "read" | "write" | "compute" | "export"
 *   - ipAddress + userAgent (from Request headers)
 *   - diff      → optional before/after JSON for writes
 *
 * Reads to one's own record are intentionally NOT logged here; FERPA
 * audit requirements target third-party access to a student's data.
 */

import { logger } from '@/lib/logger';
import { shipAuditEvent } from './shipper';

export interface AuditWriteInput {
  /** Nullable for cross-tenant actions (e.g. super-admin district view). */
  schoolId: string | null;
  actorId?: string | null;
  targetId?: string | null;
  resource: string;
  action: string;
  diff?: Record<string, unknown>;
  request?: Request;
  ipAddress?: string | null;
  userAgent?: string | null;
}

function extractIpAddress(req?: Request): string | null {
  if (!req) return null;
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip');
}

export async function writeAuditLog(input: AuditWriteInput): Promise<void> {
  try {
    const { db } = await import('@/lib/db');
    const ipAddress = input.ipAddress ?? extractIpAddress(input.request);
    const userAgent = input.userAgent ?? input.request?.headers.get('user-agent') ?? null;

    const record = await db.auditLog.create({
      data: {
        schoolId: input.schoolId,
        actorId: input.actorId ?? null,
        targetId: input.targetId ?? null,
        resource: input.resource,
        action: input.action,
        diff: input.diff ?? null,
        ipAddress,
        userAgent,
      },
    });

    // Fire-and-forget SIEM forwarding — never blocks the request path.
    shipAuditEvent({
      id: record.id,
      schoolId: record.schoolId,
      actorId: record.actorId,
      targetId: record.targetId,
      resource: record.resource,
      action: record.action,
      ipAddress: record.ipAddress,
      userAgent: record.userAgent,
    }).catch(() => undefined);
  } catch (e) {
    // Audit failure must not break the request path. Surface the error
    // via the structured logger for monitoring/alerting instead.
    logger.error('Audit log write failed', {
      error: e instanceof Error ? e.message : String(e),
      resource: input.resource,
      action: input.action,
      schoolId: input.schoolId,
      actorId: input.actorId,
      targetId: input.targetId,
    });
  }
}

/**
 * Query an audit trail for compliance review.
 * Returns the last N events on a target (e.g. a student record).
 */
export async function getAuditTrail(opts: {
  schoolId: string;
  targetId?: string;
  resource?: string;
  actorId?: string;
  limit?: number;
}): Promise<Array<{ id: string; actorId: string | null; resource: string; action: string; occurredAt: Date; ipAddress: string | null }>> {
  const { db } = await import('@/lib/db');
  return db.auditLog.findMany({
    where: {
      schoolId: opts.schoolId,
      ...(opts.targetId ? { targetId: opts.targetId } : {}),
      ...(opts.resource ? { resource: opts.resource } : {}),
      ...(opts.actorId ? { actorId: opts.actorId } : {}),
    },
    orderBy: { occurredAt: 'desc' },
    take: Math.min(opts.limit ?? 100, 500),
    select: { id: true, actorId: true, resource: true, action: true, occurredAt: true, ipAddress: true },
  });
}
