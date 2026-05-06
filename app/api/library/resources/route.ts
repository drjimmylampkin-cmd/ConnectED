import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { assertCan } from '@/lib/rbac/check';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';

const CreateSchema = z.object({
  title: z.string().min(1).max(512),
  description: z.string().max(2000).optional(),
  type: z.enum(['EBOOK', 'JOURNAL', 'RESEARCH_PAPER', 'TEXTBOOK', 'ARTICLE', 'VIDEO_LECTURE', 'DATASET', 'PRESENTATION', 'WORKSHEET', 'OTHER']),
  subject: z.string().max(64).optional(),
  gradeLevel: z.number().int().min(1).max(12).optional(),
  authors: z.array(z.string()).max(10).default([]),
  publisher: z.string().max(256).optional(),
  publishedYear: z.number().int().min(1900).max(2100).optional(),
  isbn: z.string().max(32).optional(),
  doi: z.string().max(128).optional(),
  url: z.string().url().optional(),
  tags: z.array(z.string().max(32)).max(20).default([]),
  accessLevel: z.enum(['all', 'teacher', 'admin']).default('all'),
});

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'library', 'read', 'own');

    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type');
    const subject = searchParams.get('subject');
    const search = searchParams.get('search');
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'));
    const limit = Math.min(50, parseInt(searchParams.get('limit') ?? '20'));

    // Determine accessible access levels based on role
    const accessLevels = session.roles.includes('school_admin') || session.roles.includes('super_admin')
      ? ['all', 'teacher', 'admin']
      : session.roles.includes('teacher')
        ? ['all', 'teacher']
        : ['all'];

    const { db } = await import('@/lib/db');

    const where = {
      schoolId: session.schoolId,
      isActive: true,
      accessLevel: { in: accessLevels },
      ...(type ? { type: type as Parameters<typeof db.libraryResource.findMany>[0]['where'] extends { type?: infer T } ? T : never } : {}),
      ...(subject ? { subject: { contains: subject, mode: 'insensitive' as const } } : {}),
      ...(search ? {
        OR: [
          { title: { contains: search, mode: 'insensitive' as const } },
          { description: { contains: search, mode: 'insensitive' as const } },
        ],
      } : {}),
    };

    const [resources, total] = await Promise.all([
      db.libraryResource.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true, title: true, description: true, type: true, subject: true,
          authors: true, publisher: true, publishedYear: true, isbn: true,
          doi: true, url: true, coverImageUrl: true, tags: true,
          viewCount: true, downloadCount: true, createdAt: true,
        },
      }),
      db.libraryResource.count({ where }),
    ]);

    return ok({ resources, total, page, limit });
  } catch (e) {
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'library', 'write', 'school');

    const body = CreateSchema.parse(await req.json());
    const { db } = await import('@/lib/db');

    const resource = await db.libraryResource.create({
      data: {
        schoolId: session.schoolId,
        addedBy: session.sub,
        ...body,
      },
    });

    return ok(resource, 201);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json(err('Validation error', e.errors), { status: 422 });
    }
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
