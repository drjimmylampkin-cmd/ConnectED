/** GET /api/attendance  POST /api/attendance (bulk upsert) */
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan, can } from '@/lib/rbac/check';
import { ok, created, handleError } from '@/lib/api/response';
import { parseBody, parseQuery } from '@/lib/api/validate';
import {
  ATTENDANCE_RECORDS,
  getAttendanceByCourse,
  getAttendanceByStudent,
  getAttendanceSummary,
  type AttendanceRecord,
  type AttendanceStatus,
} from '@/lib/data/attendance';

const querySchema = z.object({
  courseId:  z.string().optional(),
  studentId: z.string().optional(),
  date:      z.string().optional(),
  summary:   z.enum(['true','false']).optional(),
});

const recordSchema = z.object({
  studentId: z.string(),
  courseId:  z.string(),
  date:      z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status:    z.enum(['PRESENT','ABSENT','TARDY','EXCUSED']),
  note:      z.string().max(500).nullable().optional(),
});

const bulkSchema = z.object({
  records: z.array(recordSchema).min(1).max(100),
});

export async function GET(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    const q = parseQuery(req, querySchema);

    if (q.summary === 'true' && q.studentId) {
      const summary = getAttendanceSummary(q.studentId);
      return ok(summary);
    }

    if (q.studentId && !can(session, 'grade', 'read', 'school')) {
      // Students can only read their own
      if (q.studentId !== session.sub) {
        return ok({ records: [], total: 0 });
      }
    }

    const records = q.courseId
      ? getAttendanceByCourse(q.courseId, q.date)
      : getAttendanceByStudent(q.studentId ?? session.sub, q.courseId);

    return ok({ records, total: records.length });
  });
}

export async function POST(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'grade', 'write', 'school');
    const { records } = await parseBody(req, bulkSchema);
    const now = new Date().toISOString();
    const created_: AttendanceRecord[] = [];

    for (const r of records) {
      const existing = ATTENDANCE_RECORDS.find(
        a => a.studentId === r.studentId && a.courseId === r.courseId && a.date === r.date,
      );
      if (existing) {
        existing.status    = r.status as AttendanceStatus;
        existing.note      = r.note ?? null;
        existing.updatedAt = now;
        created_.push(existing);
      } else {
        const rec: AttendanceRecord = {
          id:          crypto.randomUUID(),
          studentId:   r.studentId,
          courseId:    r.courseId,
          date:        r.date,
          status:      r.status as AttendanceStatus,
          note:        r.note ?? null,
          recordedBy:  session.sub,
          createdAt:   now,
          updatedAt:   now,
        };
        ATTENDANCE_RECORDS.push(rec);
        created_.push(rec);
      }
    }
    return ok({ saved: created_.length, records: created_ });
  });
}

const patchSingleSchema = z.object({
  id:     z.string().min(1),
  status: z.enum(['PRESENT', 'ABSENT', 'TARDY', 'EXCUSED']).optional(),
  note:   z.string().max(500).nullable().optional(),
});

export async function PATCH(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'attendance', 'write', 'school');

    const body = await parseBody(req, patchSingleSchema);
    const rec  = ATTENDANCE_RECORDS.find(r => r.id === body.id);
    if (!rec) { const { notFound } = await import('@/lib/api/response'); return notFound('Attendance record'); }

    if (body.status) rec.status = body.status as AttendanceStatus;
    if ('note' in body) rec.note = body.note ?? null;
    rec.updatedAt = new Date().toISOString();

    return ok({ record: rec });
  });
}

export async function DELETE(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'attendance', 'write', 'school');

    const id  = new URL(req.url).searchParams.get('id');
    if (!id)  { const { badRequest } = await import('@/lib/api/response'); return badRequest('id is required'); }
    const idx = ATTENDANCE_RECORDS.findIndex(r => r.id === id);
    if (idx === -1) { const { notFound } = await import('@/lib/api/response'); return notFound('Attendance record'); }

    ATTENDANCE_RECORDS.splice(idx, 1);
    return ok({ deleted: true, id });
  });
}
