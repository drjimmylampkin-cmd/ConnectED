import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { assertCan } from '@/lib/rbac/check';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';

const CreateSessionSchema = z.object({
  courseId: z.string().uuid().optional(),
  title: z.string().min(1).max(256),
  description: z.string().max(2000).optional(),
  platform: z.enum(['INTERNAL', 'ZOOM', 'TEAMS', 'MEET']).default('INTERNAL'),
  externalMeetingId: z.string().max(256).optional(),
  externalJoinUrl: z.string().url().optional(),
  scheduledAt: z.string().datetime(),
  durationMinutes: z.number().int().min(5).max(480).default(60),
  settings: z.object({
    allowChat: z.boolean().default(true),
    enableRecording: z.boolean().default(false),
    breakoutRooms: z.boolean().default(false),
    maxParticipants: z.number().int().min(2).max(500).default(30),
  }).default({}),
});

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'video', 'join', 'own');

    const { searchParams } = new URL(req.url);
    const courseId = searchParams.get('courseId');
    const upcoming = searchParams.get('upcoming') === 'true';

    const { db } = await import('@/lib/db');

    const where = {
      schoolId: session.schoolId,
      ...(courseId ? { courseId } : {}),
      ...(upcoming ? { scheduledAt: { gte: new Date() }, status: { in: ['SCHEDULED', 'LIVE'] as const } } : {}),
    };

    const sessions = await db.videoSession.findMany({
      where,
      orderBy: { scheduledAt: 'asc' },
      take: 50,
    });

    return ok(sessions);
  } catch (e) {
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'video', 'host', 'school');

    const body = CreateSessionSchema.parse(await req.json());
    const { db } = await import('@/lib/db');

    const videoSession = await db.videoSession.create({
      data: {
        schoolId: session.schoolId,
        courseId: body.courseId ?? null,
        hostId: session.sub,
        title: body.title,
        description: body.description ?? null,
        platform: body.platform,
        externalMeetingId: body.externalMeetingId ?? null,
        externalJoinUrl: body.externalJoinUrl ?? null,
        scheduledAt: new Date(body.scheduledAt),
        durationMinutes: body.durationMinutes,
        settings: body.settings,
      },
    });

    return ok(videoSession, 201);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json(err('Validation error', e.errors), { status: 422 });
    }
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
