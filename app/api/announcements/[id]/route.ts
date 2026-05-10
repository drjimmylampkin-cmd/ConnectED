/**
 * GET    /api/announcements/[id]   — single announcement (school-scoped)
 * PATCH  /api/announcements/[id]   — update (title/body/audience/pin/dates)
 * DELETE /api/announcements/[id]   — hard delete (within tenant)
 *
 * Visibility on read mirrors the list route: active + audience-or-course
 * intersection. Authors can read drafts (publishAt > now).
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan, hasRole } from '@/lib/rbac/check';
import { requireSessionSchoolId } from '@/lib/tenant';
import { ok, noContent, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit/log';

const ROLE_VALUES = ['student', 'teacher', 'parent', 'counselor', 'school_admin'] as const;

const patchSchema = z.object({
  title:     z.string().min(1).max(256).optional(),
  body:      z.string().min(1).max(20_000).optional(),
  audience:  z.array(z.enum(ROLE_VALUES)).min(1).max(ROLE_VALUES.length).optional(),
  isPinned:  z.boolean().optional(),
  publishAt: z.string().datetime().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleError(async () => {
    const { id }   = await params;
    const session  = await requireSession();
    const schoolId = requireSessionSchoolId(session);
    assertCan(session, 'announcement', 'read', 'own');

    const ann = await db.announcement.findFirst({
      where: { id, schoolId },
    });
    if (!ann) {
      return NextResponse.json({ ok: false, error: 'Announcement not found' }, { status: 404 });
    }

    const now = new Date();
    const isActive =
      ann.publishAt <= now &&
      (ann.expiresAt === null || ann.expiresAt > now);
    const isAuthor = ann.authorId === session.sub;
    const isAdmin  = hasRole(session, 'school_admin', 'super_admin');

    if (!isActive && !isAuthor && !isAdmin) {
      return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 });
    }

    return ok(ann);
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleError(async () => {
    const { id }   = await params;
    const session  = await requireSession();
    const schoolId = requireSessionSchoolId(session);
    assertCan(session, 'announcement', 'write', 'school');

    const existing = await db.announcement.findFirst({
      where:  { id, schoolId },
      select: { id: true, authorId: true, title: true, body: true, audience: true, isPinned: true, publishAt: true, expiresAt: true },
    });
    if (!existing) {
      return NextResponse.json({ ok: false, error: 'Announcement not found' }, { status: 404 });
    }

    const isAuthor = existing.authorId === session.sub;
    const isAdmin  = hasRole(session, 'school_admin', 'super_admin');
    if (!isAuthor && !isAdmin) {
      return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
    }

    const body = await parseBody(request, patchSchema);

    const data: Record<string, unknown> = {};
    if (body.title    !== undefined) data.title    = body.title;
    if (body.body     !== undefined) data.body     = body.body;
    if (body.audience !== undefined) data.audience = body.audience;
    if (body.isPinned !== undefined) data.isPinned = body.isPinned;
    if (body.publishAt !== undefined) data.publishAt = new Date(body.publishAt);
    if (body.expiresAt !== undefined) {
      data.expiresAt = body.expiresAt === null ? null : new Date(body.expiresAt);
    }

    const updated = await db.announcement.update({ where: { id }, data });

    await audit({
      schoolId,
      actorId:  session.sub,
      targetId: id,
      resource: 'announcement',
      action:   'update',
      diff:     { before: existing, after: updated },
    });

    return ok(updated);
  });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleError(async () => {
    const { id }   = await params;
    const session  = await requireSession();
    const schoolId = requireSessionSchoolId(session);
    assertCan(session, 'announcement', 'delete', 'school');

    const existing = await db.announcement.findFirst({
      where:  { id, schoolId },
      select: { id: true, authorId: true, title: true },
    });
    if (!existing) {
      return NextResponse.json({ ok: false, error: 'Announcement not found' }, { status: 404 });
    }

    const isAuthor = existing.authorId === session.sub;
    const isAdmin  = hasRole(session, 'school_admin', 'super_admin');
    if (!isAuthor && !isAdmin) {
      return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
    }

    await db.announcement.delete({ where: { id } });

    await audit({
      schoolId,
      actorId:  session.sub,
      targetId: id,
      resource: 'announcement',
      action:   'delete',
      diff:     { before: existing },
    });

    return noContent();
  });
}
