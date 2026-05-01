export const runtime = 'nodejs';

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { ok, created, handleError } from '@/lib/api/response';
import { parseBody, parseQuery, paginationSchema, paginate } from '@/lib/api/validate';
import {
  RUBRICS, CRITERIA, LEVELS, DESCRIPTORS,
  getRubricsBySchool, getRubricsByTeacher,
  computeMaxScore,
  type Rubric, type Criterion, type PerformanceLevel,
} from '@/lib/data/rubrics';
import { DEMO_SCHOOL_ID } from '@/lib/auth/constants';

const isDev = () =>
  process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

const querySchema = paginationSchema.extend({
  search:     z.string().optional(),
  type:       z.enum(['analytic', 'holistic', 'single_point']).optional(),
  template:   z.coerce.boolean().optional(),
  mine:       z.coerce.boolean().default(false),
});

const levelSchema = z.object({
  label:  z.string().min(1).max(64),
  points: z.number().int().min(0).max(1000),
});

const criterionSchema = z.object({
  title:       z.string().min(1).max(256),
  description: z.string().max(1000).optional(),
  weight:      z.number().int().min(1).max(10).default(1),
});

const createSchema = z.object({
  title:          z.string().min(1).max(256),
  description:    z.string().max(2000).optional(),
  type:           z.enum(['analytic', 'holistic', 'single_point']).default('analytic'),
  educationLevel: z.string().min(1).max(128).default('High School'),
  scoringType:    z.enum(['weighted', 'equal']).default('equal'),
  isTemplate:     z.boolean().default(false),
  assignmentId:   z.string().uuid().optional(),
  criteria:       z.array(criterionSchema).min(1).max(20).optional(),
  levels:         z.array(levelSchema).min(2).max(6).optional(),
  descriptors:    z.record(z.string()).optional(), // `${criterionIdx}:${levelIdx}` => text
});

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    const q       = parseQuery(request.nextUrl.searchParams, querySchema);

    if (!isDev()) {
      const { db } = await import('@/lib/db');
      const roles = session.roles as string[];

      const where: Record<string, unknown> = {
        schoolId: session.schoolId,
        ...(q.type     ? { type: q.type }          : {}),
        ...(q.template != null ? { isTemplate: q.template } : {}),
        ...(q.mine || roles.includes('teacher') ? { createdBy: session.sub } : {}),
        ...(q.search ? {
          OR: [
            { title:       { contains: q.search, mode: 'insensitive' } },
            { description: { contains: q.search, mode: 'insensitive' } },
          ],
        } : {}),
      };

      const page  = q.page  as number;
      const limit = q.limit as number;
      const [total, rubrics] = await Promise.all([
        (db as any).rubric?.count({ where }) ?? 0,
        (db as any).rubric?.findMany({
          where,
          orderBy: { updatedAt: 'desc' },
          skip:    (page - 1) * limit,
          take:    limit,
          include: { criteria: true, levels: true },
        }) ?? [],
      ]);
      return ok({ rubrics, pagination: paginate(total, page, limit) });
    }

    // Dev / demo: in-memory
    const roles = session.roles as string[];
    let rubrics = (q.mine || roles.includes('teacher'))
      ? getRubricsByTeacher(session.sub)
      : getRubricsBySchool(session.schoolId ?? DEMO_SCHOOL_ID);

    if (q.type)             rubrics = rubrics.filter(r => r.type === q.type);
    if (q.template != null) rubrics = rubrics.filter(r => r.isTemplate === q.template);
    if (q.search)           rubrics = rubrics.filter(r =>
      r.title.toLowerCase().includes(q.search!.toLowerCase()) ||
      (r.description ?? '').toLowerCase().includes(q.search!.toLowerCase()),
    );

    const page  = q.page  as number;
    const limit = q.limit as number;
    return ok({
      rubrics:    rubrics.slice((page - 1) * limit, page * limit),
      pagination: paginate(rubrics.length, page, limit),
    });
  });
}

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const session  = await requireSession();
    const body     = await parseBody(request, createSchema);
    const schoolId = session.schoolId ?? DEMO_SCHOOL_ID;

    const rubricId = crypto.randomUUID();
    const now      = new Date().toISOString();

    // Build default levels if not provided
    const rawLevels = body.levels ?? [
      { label: 'Exemplary',  points: 4 },
      { label: 'Proficient', points: 3 },
      { label: 'Developing', points: 2 },
      { label: 'Beginning',  points: 1 },
    ];

    const levels: PerformanceLevel[] = rawLevels.map((l, i) => ({
      id: crypto.randomUUID(), rubricId,
      label: l.label, points: l.points,
      order: i, description: null,
      createdAt: now, updatedAt: now,
    }));

    const rawCriteria = body.criteria ?? [];
    const criteria: Criterion[] = rawCriteria.map((c, i) => ({
      id: crypto.randomUUID(), rubricId,
      title: c.title, description: c.description ?? null,
      weight: c.weight ?? 1, order: i,
      createdAt: now, updatedAt: now,
    }));

    const maxScore = computeMaxScore(criteria, levels, body.scoringType);

    const rubric: Rubric = {
      id: rubricId, schoolId, createdBy: session.sub,
      title: body.title, description: body.description ?? null,
      type: body.type, educationLevel: body.educationLevel,
      scoringType: body.scoringType, maxScore,
      isTemplate: body.isTemplate, isPublished: false,
      assignmentId: body.assignmentId ?? null,
      version: 1, createdAt: now, updatedAt: now,
    };

    if (!isDev()) {
      const { db } = await import('@/lib/db');
      await (db as any).rubric?.create({ data: { ...rubric, criteria: { create: criteria }, levels: { create: levels } } });
    } else {
      RUBRICS.push(rubric);
      CRITERIA.push(...criteria);
      LEVELS.push(...levels);
    }

    return created({ ...rubric, criteria, levels, descriptors: [] });
  });
}
