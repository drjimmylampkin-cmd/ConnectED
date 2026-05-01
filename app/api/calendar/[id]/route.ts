/**
 * GET    /api/calendar/[id]  — fetch a single calendar event
 * PATCH  /api/calendar/[id]  — update a calendar event (teacher/admin)
 * DELETE /api/calendar/[id]  — delete a calendar event (teacher/admin)
 */

import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, notFound, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';

export const runtime = 'nodejs';

// Shared event store imported from parent route module
// In production these would both hit the same DB table.
// In dev we share the EVENTS array via a module-level singleton.
interface CalendarEvent {
  id: string; title: string; date: string; time?: string;
  type: 'assignment' | 'session' | 'holiday' | 'event';
  courseTitle?: string; createdBy?: string; schoolId?: string;
}

const EVENTS: CalendarEvent[] = (global as Record<string, unknown>).__calendarEvents as CalendarEvent[] ?? [];

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    await requireSession();
    const { id } = await params;
    const event  = EVENTS.find(e => e.id === id);
    if (!event) return notFound('Event');
    return ok({ event });
  });
}

const patchSchema = z.object({
  title:       z.string().min(1).max(200).optional(),
  date:        z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  time:        z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  type:        z.enum(['assignment', 'session', 'holiday', 'event']).optional(),
  courseTitle: z.string().max(200).nullable().optional(),
});

export async function PATCH(req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'course', 'write', 'school');

    const { id } = await params;
    const idx    = EVENTS.findIndex(e => e.id === id);
    if (idx === -1) return notFound('Event');

    const body = await parseBody(req, patchSchema);
    EVENTS[idx] = { ...EVENTS[idx], ...body };
    return ok({ event: EVENTS[idx] });
  });
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'course', 'write', 'school');

    const { id } = await params;
    const idx    = EVENTS.findIndex(e => e.id === id);
    if (idx === -1) return notFound('Event');

    EVENTS.splice(idx, 1);
    return ok({ deleted: true, id });
  });
}
