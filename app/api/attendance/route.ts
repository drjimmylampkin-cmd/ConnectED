import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { assertCan } from '@/lib/rbac/check';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';

const AttendanceEntrySchema = z.object({
  studentId: z.string().uuid(),
  courseId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED', 'REMOTE']),
  minutesLate: z.number().int().min(0).max(120).optional().default(0),
  note: z.string().max(500).optional(),
});

const BulkSchema = z.object({
  records: z.array(AttendanceEntrySchema).min(1).max(100),
});

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'attendance', 'read', 'school');

    const { searchParams } = new URL(req.url);
    const courseId = searchParams.get('courseId');
    const date = searchParams.get('date');
    const studentId = searchParams.get('studentId');

    const { db } = await import('@/lib/db');

    const records = await db.attendanceRecord.findMany({
      where: {
        schoolId: session.schoolId,
        ...(courseId ? { courseId } : {}),
        ...(studentId ? { studentId } : {}),
        ...(date ? { date: new Date(date) } : {}),
      },
      orderBy: { date: 'desc' },
      take: 200,
    });

    return ok(records);
  } catch (e) {
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'attendance', 'write', 'school');

    const body = BulkSchema.parse(await req.json());
    const { db } = await import('@/lib/db');

    // Upsert all records (idempotent — re-taking roll updates existing)
    const results = await Promise.all(
      body.records.map(r =>
        db.attendanceRecord.upsert({
          where: {
            studentId_courseId_date: {
              studentId: r.studentId,
              courseId: r.courseId,
              date: new Date(r.date),
            },
          },
          create: {
            studentId: r.studentId,
            courseId: r.courseId,
            schoolId: session.schoolId,
            date: new Date(r.date),
            status: r.status,
            minutesLate: r.minutesLate ?? 0,
            note: r.note,
            recordedBy: session.sub,
          },
          update: {
            status: r.status,
            minutesLate: r.minutesLate ?? 0,
            note: r.note,
            recordedBy: session.sub,
          },
        })
      )
    );

    return ok({ saved: results.length }, 201);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json(err('Validation error', e.errors), { status: 422 });
    }
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
