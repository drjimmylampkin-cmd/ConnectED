import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ok, err, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

// Discriminated union: each report type only accepts its valid statuses.
// AIDetectionReport supports: pending | reviewed | dismissed | escalated
// PlagiarismReport     supports: pending | reviewed | dismissed | confirmed
const aiDetectionSchema = z.object({
  reportType: z.literal('ai_detection'),
  reportId: z.string().uuid(),
  status: z.enum(['reviewed', 'dismissed', 'escalated']).optional(),
  teacherOverride: z.enum(['human', 'ai', 'uncertain']).optional(),
  note: z.string().max(4000).optional(),
});

const plagiarismSchema = z.object({
  reportType: z.literal('plagiarism'),
  reportId: z.string().uuid(),
  status: z.enum(['reviewed', 'dismissed', 'confirmed']).optional(),
  note: z.string().max(4000).optional(),
});

const bodySchema = z.discriminatedUnion('reportType', [aiDetectionSchema, plagiarismSchema]);

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'integrity',
      action: 'override',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'integrity.review',
      rateLimitMax: 120,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const body = bodySchema.parse(await request.json());
    const reviewer = guarded.ctx.session.sub;
    const now = new Date();

    if (body.reportType === 'ai_detection') {
      const existing = await db.aIDetectionReport.findFirst({
        where: { id: body.reportId, schoolId: guarded.ctx.schoolId },
        select: { id: true },
      });

      if (!existing) {
        return NextResponse.json(err('AI detection report not found'), { status: 404 });
      }

      const updated = await db.aIDetectionReport.update({
        where: { id: body.reportId },
        data: {
          status: body.status ?? 'reviewed',
          teacherOverride: body.teacherOverride,
          teacherNote: body.note,
          reviewedBy: reviewer,
          reviewedAt: now,
        },
      });

      return ok(updated);
    }

    // plagiarism
    const existing = await db.plagiarismReport.findFirst({
      where: { id: body.reportId, schoolId: guarded.ctx.schoolId },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(err('Plagiarism report not found'), { status: 404 });
    }

    const updated = await db.plagiarismReport.update({
      where: { id: body.reportId },
      data: {
        status: body.status ?? 'reviewed',
        reviewNote: body.note,
        reviewedBy: reviewer,
        reviewedAt: now,
      },
    });

    return ok(updated);
  });
}
