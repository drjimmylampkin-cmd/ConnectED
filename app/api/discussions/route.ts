import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { assertCan } from '@/lib/rbac/check';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

const CreateThreadSchema = z.object({
  courseId: z.string().uuid().optional(),
  title: z.string().min(3).max(512),
  body: z.string().min(10).max(50000),
  tags: z.array(z.string().max(32)).max(10).default([]),
});

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'discussion', 'read', 'school');

    const { searchParams } = new URL(req.url);
    const courseId = searchParams.get('courseId');
    const tag = searchParams.get('tag');
    const search = searchParams.get('search');
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'));
    const limit = Math.min(50, parseInt(searchParams.get('limit') ?? '20'));

    const { db } = await import('@/lib/db');

    const where = {
      schoolId: session.schoolId,
      isDeleted: false,
      ...(courseId ? { courseId } : {}),
      ...(tag ? { tags: { has: tag } } : {}),
      ...(search ? { title: { contains: search, mode: 'insensitive' as const } } : {}),
    };

    const [threads, total] = await Promise.all([
      db.discussionThread.findMany({
        where,
        orderBy: [{ isPinned: 'desc' }, { lastActivityAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          _count: { select: { replies: { where: { isDeleted: false } } } },
        },
      }),
      db.discussionThread.count({ where }),
    ]);

    return ok({ threads, total, page, limit });
  } catch (e) {
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'discussion', 'write', 'own');

    const rl = await rateLimit('discussions.create', session.userId, { limit: 20, windowSec: 3600 });
    if (!rl.allowed) {
      return NextResponse.json(err('Too many requests'), {
        status: 429, headers: { 'Retry-After': String(rl.retryAfter) },
      });
    }

    const body = CreateThreadSchema.parse(await req.json());
    const { db } = await import('@/lib/db');

    const thread = await db.discussionThread.create({
      data: {
        schoolId: session.schoolId,
        courseId: body.courseId ?? null,
        authorId: session.sub,
        title: body.title,
        body: body.body,
        tags: body.tags,
      },
    });

    return ok(thread, 201);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json(err('Validation error', e.errors), { status: 422 });
    }
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
