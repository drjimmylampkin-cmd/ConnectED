/**
 * AuditLog writer.
 *
 * Persists actor / target / before+after diff for sensitive mutations to the
 * existing `audit_logs` table (prisma/schema.prisma:849). Used by routes that
 * grade, message, announce, review reports, change roles, etc.
 *
 * Failures are logged but never raised to the caller — an audit-log write
 * failure should not roll back the user-facing mutation. Operators monitor
 * the warn-level entries.
 */

import { db } from '@/lib/db';
import { logger } from '@/lib/logger';

export interface AuditEntry {
  schoolId?: string | null;
  actorId?:  string | null;
  targetId?: string | null;
  resource:  string;
  action:    string;
  diff?:     Record<string, unknown> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export async function audit(entry: AuditEntry): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        schoolId:  entry.schoolId  ?? null,
        actorId:   entry.actorId   ?? null,
        targetId:  entry.targetId  ?? null,
        resource:  entry.resource,
        action:    entry.action,
        diff:      entry.diff      ?? null,
        ipAddress: entry.ipAddress ?? null,
        userAgent: entry.userAgent ?? null,
      },
    });
  } catch (err) {
    logger.warn('audit log persist failed', {
      resource: entry.resource,
      action:   entry.action,
      error:    err instanceof Error ? err.message : String(err),
    });
  }
}
