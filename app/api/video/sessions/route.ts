import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { assertCan } from '@/lib/rbac/check';
import { ok, err } from '@/lib/api/response';
import { IntegrationConfigError } from '@/lib/integrations/types';
import { runIntegrationOperation } from '@/lib/integrations/registry';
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

    let externalMeetingId = body.externalMeetingId ?? null;
    let externalJoinUrl = body.externalJoinUrl ?? null;

    if (body.platform !== 'INTERNAL') {
      if (!session.schoolId) return NextResponse.json(err('School context is required for video integrations'), { status: 503 });
      const provider = body.platform.toLowerCase() as 'zoom' | 'teams' | 'meet';
      const startsAt = new Date(body.scheduledAt).toISOString();
      const result = await runIntegrationOperation({
        schoolId: session.schoolId,
        type: provider,
        operation: 'action',
        actorId: session.sub,
        payload: {
          topic: body.title,
          subject: body.title,
          summary: body.title,
          start_time: startsAt,
          startDateTime: startsAt,
          endDateTime: new Date(new Date(body.scheduledAt).getTime() + body.durationMinutes * 60_000).toISOString(),
          duration: body.durationMinutes,
          agenda: body.description,
        },
      });
      if (!result.ok) return NextResponse.json(err(result.error ?? result.message), { status: result.statusCode ?? 502 });
      const data = (result.data ?? {}) as Record<string, unknown>;
      externalMeetingId = String(data.id ?? data.meetingId ?? data.eventId ?? externalMeetingId ?? '');
      externalJoinUrl = String(data.join_url ?? data.joinUrl ?? data.joinWebUrl ?? data.htmlLink ?? externalJoinUrl ?? '');
    }

    const videoSession = await db.videoSession.create({
      data: {
        schoolId: session.schoolId,
        courseId: body.courseId ?? null,
        hostId: session.sub,
        title: body.title,
        description: body.description ?? null,
        platform: body.platform,
        externalMeetingId: externalMeetingId || null,
        externalJoinUrl: externalJoinUrl || null,
        scheduledAt: new Date(body.scheduledAt),
        durationMinutes: body.durationMinutes,
        settings: body.settings,
      },
    });

    return ok(videoSession, 201);
  } catch (e) {
    if (e instanceof IntegrationConfigError) {
      return NextResponse.json(err(e.message), { status: e.statusCode });
    }
    if (e instanceof z.ZodError) {
      return NextResponse.json(err('Validation error', e.errors), { status: 422 });
    }
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
