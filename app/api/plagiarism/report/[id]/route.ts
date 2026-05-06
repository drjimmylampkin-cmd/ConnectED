import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { assertCan } from '@/lib/rbac/check';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';

const ReviewSchema = z.object({
  status: z.enum(['reviewed', 'dismissed', 'confirmed']),
  reviewNote: z.string().max(1000).optional(),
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
    const report = await db.plagiarismReport.findUnique({ where: { id } });

    if (!report) return NextResponse.json(err('Not found'), { status: 404 });

    // Same-school check; global admins bypass
    if (report.schoolId !== session.schoolId) {
      assertCan(session, 'integrity', 'read', 'global');
    } else {
      assertCan(session, 'integrity', 'read', 'school');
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
    const existing = await db.plagiarismReport.findUnique({
      where: { id },
      select: { schoolId: true },
    });
    if (!existing) return NextResponse.json(err('Not found'), { status: 404 });
    if (existing.schoolId !== session.schoolId) {
      return NextResponse.json(err('Forbidden'), { status: 403 });
    }

    const report = await db.plagiarismReport.update({
      where: { id },
      data: {
        reviewNote: body.reviewNote,
        reviewedBy: session.sub,
        reviewedAt: new Date(),
        status: body.status,
      },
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
