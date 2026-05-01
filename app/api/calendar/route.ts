/** GET /api/calendar  POST /api/calendar  PATCH /api/calendar?id=  DELETE /api/calendar?id= */
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, created, notFound, handleError } from '@/lib/api/response';
import { parseBody, parseQuery } from '@/lib/api/validate';

export const runtime = 'nodejs';

interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time?: string;
  type: 'assignment' | 'session' | 'holiday' | 'event';
  courseTitle?: string;
  createdBy?: string;
  schoolId?: string;
}

// In-memory store for demo / dev mode
const EVENTS: CalendarEvent[] = [];

function isDev() {
  return process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
}

const querySchema = z.object({
  year:  z.string().regex(/^\d{4}$/).optional(),
  month: z.string().regex(/^\d{1,2}$/).optional(),
  type:  z.enum(['assignment', 'session', 'holiday', 'event']).optional(),
});

const createSchema = z.object({
  title:       z.string().min(1).max(200),
  date:        z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time:        z.string().regex(/^\d{2}:\d{2}$/).optional(),
  type:        z.enum(['assignment', 'session', 'holiday', 'event']),
  courseTitle: z.string().max(200).optional(),
});

function pad(n: number) { return String(n).padStart(2, '0'); }

function generateDemoEvents(year: number, month: number): CalendarEvent[] {
  const d = (day: number) => `${year}-${pad(month)}-${pad(day)}`;
  return [
    { id: '1', title: 'AP English Essay Due',        date: d(5),  type: 'assignment', courseTitle: 'AP English Literature', time: '23:59' },
    { id: '2', title: 'Algebra II Exam',             date: d(10), type: 'assignment', courseTitle: 'Algebra II',            time: '10:00' },
    { id: '3', title: 'History Study Session',       date: d(12), type: 'session',    courseTitle: 'AP US History',         time: '16:00' },
    { id: '4', title: 'College Application Workshop',date: d(15), type: 'event' },
    { id: '5', title: 'Reading Journal Due',         date: d(18), type: 'assignment', courseTitle: 'AP English Literature', time: '23:59' },
    { id: '6', title: 'Math Live Review',            date: d(20), type: 'session',    courseTitle: 'Algebra II',            time: '15:30' },
    { id: '7', title: 'Quarter Break',               date: d(25), type: 'holiday' },
  ];
}

export async function GET(req: NextRequest) {
  return handleError(async () => {
    await requireSession();
    const q = parseQuery(req, querySchema);

    const year  = q.year  ? parseInt(q.year,  10) : new Date().getFullYear();
    const month = q.month ? parseInt(q.month, 10) : new Date().getMonth() + 1;

    if (isDev()) {
      const demo = generateDemoEvents(year, month);
      const filtered = q.type ? demo.filter(e => e.type === q.type) : demo;
      return ok({ events: filtered, total: filtered.length });
    }

    const { db } = await import('@/lib/db');
    const monthStr = `${year}-${pad(month)}`;
    const events = await (db as any).calendarEvent?.findMany({
      where: {
        date: { startsWith: monthStr },
        ...(q.type ? { type: q.type } : {}),
      },
      orderBy: { date: 'asc' },
    }) ?? generateDemoEvents(year, month);

    return ok({ events, total: events.length });
  });
}

export async function POST(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'course', 'write', 'school');
    const body = await parseBody(req, createSchema);

    if (isDev()) {
      const event: CalendarEvent = {
        id:          crypto.randomUUID(),
        ...body,
        createdBy:   session.sub,
      };
      EVENTS.push(event);
      return created({ event });
    }

    const { db } = await import('@/lib/db');
    const event = await (db as any).calendarEvent?.create({
      data: {
        ...body,
        createdBy: session.sub,
        schoolId:  session.schoolId,
      },
    }) ?? { id: crypto.randomUUID(), ...body, createdBy: session.sub };

    return created({ event });
  });
}

const patchSchema = createSchema.partial().extend({ id: z.string().min(1) });
const idSchema    = z.object({ id: z.string().min(1) });

export async function PATCH(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'course', 'write', 'school');
    const body = await parseBody(req, patchSchema);

    if (isDev()) {
      const idx = EVENTS.findIndex(e => e.id === body.id);
      if (idx === -1) return notFound('Event');
      EVENTS[idx] = { ...EVENTS[idx], ...body };
      return ok({ event: EVENTS[idx] });
    }

    const { db } = await import('@/lib/db');
    const event = await (db as any).calendarEvent?.update({
      where: { id: body.id },
      data:  body,
    });
    if (!event) return notFound('Event');
    return ok({ event });
  });
}

export async function DELETE(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'course', 'write', 'school');
    const q = parseQuery(req, idSchema);

    if (isDev()) {
      const idx = EVENTS.findIndex(e => e.id === q.id);
      if (idx === -1) return notFound('Event');
      EVENTS.splice(idx, 1);
      return ok({ deleted: true, id: q.id });
    }

    const { db } = await import('@/lib/db');
    await (db as any).calendarEvent?.delete({ where: { id: q.id } });
    return ok({ deleted: true, id: q.id });
  });
}
