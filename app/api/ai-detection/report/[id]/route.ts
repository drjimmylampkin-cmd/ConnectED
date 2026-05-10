import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { assertCan } from '@/lib/rbac/check';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';
import { buildAIReviewAuditData } from '@/lib/integrity/review';

export const runtime = 'nodejs';

const ReviewSchema = z.object({
  teacherOverride: z.enum(['human', 'ai', 'uncertain']),
  teacherNote: z.string().max(1000).optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    const { db } = await import('@/lib/db');
    const report = await db.aIDetectionReport.findUnique({ where: { id } });

    if (!report) return NextResponse.json(err('Not found'), { status: 404 });

    // Students can only view their own reports
    if (session.roles.includes('student') && report.studentId !== session.sub) {
      return NextResponse.json(err('Forbidden'), { status: 403 });
    }
    // Teachers/admins must be in same school
    if (report.schoolId !== session.schoolId) {
      assertCan(session, 'integrity', 'read', 'global');
    }

    return ok(report);
  } catch (e) {
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'integrity', 'override', 'school');

    const body = ReviewSchema.parse(await req.json());
    const { db } = await import('@/lib/db');

    // Verify the report belongs to the caller's school before mutating.
    const existing = await db.aIDetectionReport.findUnique({
      where: { id },
      select: { schoolId: true, studentId: true, status: true, teacherOverride: true, teacherNote: true },
    });
    if (!existing) return NextResponse.json(err('Not found'), { status: 404 });
    if (existing.schoolId !== session.schoolId) {
      return NextResponse.json(err('Forbidden'), { status: 403 });
    }

    const report = await db.aIDetectionReport.update({
      where: { id },
      data: {
        teacherOverride: body.teacherOverride,
        teacherNote: body.teacherNote,
        reviewedBy: session.sub,
        reviewedAt: new Date(),
        status: 'reviewed',
      },
    });

    await db.auditLog.create({
      data: buildAIReviewAuditData({
        session,
        reportId: id,
        studentId: existing.studentId,
        before: existing,
        after: report,
        ipAddress: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null,
        userAgent: req.headers.get('user-agent') ?? null,
      }),
    });

    return ok(report);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json(err('Validation error', e.errors), { status: 422 });
    }
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
