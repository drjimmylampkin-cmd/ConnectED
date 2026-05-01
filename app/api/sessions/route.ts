/** GET /api/sessions  POST /api/sessions  PATCH /api/sessions  DELETE /api/sessions?id= */
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, created, notFound, handleError } from '@/lib/api/response';
import { parseBody, parseQuery, paginationSchema } from '@/lib/api/validate';
import { LIVE_SESSIONS, type LiveSession } from '@/lib/data/sessions';

const querySchema = paginationSchema.extend({
  courseId: z.string().optional(),
  status:   z.enum(['scheduled','active','ended']).optional(),
});

const createSchema = z.object({
  courseId:           z.string(),
  title:              z.string().min(1).max(256),
  description:        z.string().max(2000).nullable().optional(),
  platform:           z.enum(['teams','zoom','meet','native']).default('teams'),
  startTime:          z.string().datetime(),
  duration:           z.number().int().min(5).max(240).default(60),
  maxParticipants:    z.number().int().min(1).optional(),
  transcriptEnabled:  z.boolean().default(true),
  captionsEnabled:    z.boolean().default(true),
});

export async function GET(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    const q = parseQuery(req, querySchema);
    let items = LIVE_SESSIONS.filter(s =>
      (!q.courseId || s.courseId === q.courseId) &&
      (!q.status   || s.status   === q.status),
    );
    // Students only see sessions for their enrolled courses
    const isPrivileged = session.roles.some(r =>
      ['teacher', 'school_admin', 'super_admin'].includes(r as string),
    );
    if (!isPrivileged) {
      const isDev = process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
      if (!isDev) {
        try {
          const { db } = await import('@/lib/db');
          const enrollments = await (db as any).enrollment?.findMany({
            where:  { studentId: session.sub },
            select: { courseId: true },
          }) ?? [];
          const enrolledIds = new Set(enrollments.map((e: { courseId: string }) => e.courseId));
          items = items.filter(s => enrolledIds.has(s.courseId));
        } catch {
          // If enrollment table is unavailable, fail closed — show nothing to students
          items = [];
        }
      }
      // In dev mode, students see all sessions (demo data has no enrollment records)
    }
    items = items.sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
    return ok({ sessions: items, total: items.length });
  });
}

export async function POST(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'course', 'write', 'school');
    const body = await parseBody(req, createSchema);
    const now  = new Date().toISOString();

    const ls: LiveSession = {
      id:                 crypto.randomUUID(),
      courseId:           body.courseId,
      teacherId:          session.sub,
      title:              body.title,
      description:        body.description ?? null,
      platform:           body.platform ?? 'teams',
      meetingUrl:         null,   // populated by meetings service
      meetingId:          null,
      status:             'scheduled',
      startTime:          body.startTime,
      endTime:            null,
      duration:           body.duration ?? 60,
      participantCount:   0,
      maxParticipants:    body.maxParticipants ?? null,
      recordingUrl:       null,
      transcriptEnabled:  body.transcriptEnabled ?? true,
      captionsEnabled:    body.captionsEnabled ?? true,
      createdAt:          now,
      updatedAt:          now,
    };
    LIVE_SESSIONS.push(ls);
    return created(ls);
  });
}

const patchSchema = z.object({
  id:     z.string().min(1),
  status: z.enum(['scheduled', 'active', 'ended']).optional(),
  title:  z.string().min(1).max(256).optional(),
  endTime: z.string().datetime().nullable().optional(),
  recordingUrl: z.string().url().nullable().optional(),
});

export async function PATCH(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'course', 'write', 'school');

    const body = await parseBody(req, patchSchema);
    const idx  = LIVE_SESSIONS.findIndex(s => s.id === body.id);
    if (idx === -1) return notFound('Session');

    LIVE_SESSIONS[idx] = { ...LIVE_SESSIONS[idx], ...body, updatedAt: new Date().toISOString() };
    return ok({ session: LIVE_SESSIONS[idx] });
  });
}

export async function DELETE(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'course', 'write', 'school');

    const q   = parseQuery(req, z.object({ id: z.string().min(1) }));
    const idx = LIVE_SESSIONS.findIndex(s => s.id === q.id);
    if (idx === -1) return notFound('Session');

    LIVE_SESSIONS.splice(idx, 1);
    return ok({ deleted: true, id: q.id });
  });
}
