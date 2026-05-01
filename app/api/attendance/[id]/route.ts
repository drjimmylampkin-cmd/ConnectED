/**
 * GET    /api/attendance/[id]  — fetch a single attendance record
 * PATCH  /api/attendance/[id]  — update status/note (teacher/admin)
 * DELETE /api/attendance/[id]  — delete a record (admin only)
 */

import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, notFound, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { ATTENDANCE_RECORDS, type AttendanceStatus } from '@/lib/data/attendance';

export const runtime = 'nodejs';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    const { id }  = await params;

    const record = ATTENDANCE_RECORDS.find(r => r.id === id);
    if (!record) return notFound('Attendance record');

    // Students can only view their own records
    if (!assertCan(session, 'attendance', 'read', 'school') && record.studentId !== session.sub) {
      return notFound('Attendance record');
    }

    return ok({ record });
  });
}

const patchSchema = z.object({
  status: z.enum(['PRESENT', 'ABSENT', 'TARDY', 'EXCUSED']).optional(),
  note:   z.string().max(500).nullable().optional(),
});

export async function PATCH(req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'attendance', 'write', 'school');

    const { id } = await params;
    const record = ATTENDANCE_RECORDS.find(r => r.id === id);
    if (!record) return notFound('Attendance record');

    const body = await parseBody(req, patchSchema);
    if (body.status) record.status = body.status as AttendanceStatus;
    if ('note' in body) record.note = body.note ?? null;
    record.updatedAt = new Date().toISOString();

    return ok({ record });
  });
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'attendance', 'write', 'school');

    const { id } = await params;
    const idx    = ATTENDANCE_RECORDS.findIndex(r => r.id === id);
    if (idx === -1) return notFound('Attendance record');

    ATTENDANCE_RECORDS.splice(idx, 1);
    return ok({ deleted: true, id });
  });
}
