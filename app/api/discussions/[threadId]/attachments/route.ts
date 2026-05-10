/**
 * GET  /api/discussions/[threadId]/attachments
 * POST /api/discussions/[threadId]/attachments
 *
 * Binds an UploadedFile to a DiscussionThread. The two-step pattern is:
 *   1. Client uploads bytes to /api/uploads → receives { id, url, ... }.
 *   2. Client POSTs { uploadId } here to attach to the thread.
 *
 * This keeps the upload pipeline (storage adapter, magic-byte sniff,
 * tenant-scoped key) in one place and lets attachments be added/removed
 * without re-uploading.
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan, hasRole } from '@/lib/rbac/check';
import { requireSessionSchoolId } from '@/lib/tenant';
import { ok, created, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit/log';

export const runtime = 'nodejs';

const attachSchema = z.object({
  uploadId: z.string().uuid(),
});

async function loadThread(threadId: string, schoolId: string) {
  return db.discussionThread.findFirst({
    where:  { id: threadId, schoolId, isDeleted: false },
    select: { id: true, authorId: true },
  });
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> },
) {
  return handleError(async () => {
    const { threadId } = await params;
    const session  = await requireSession();
    const schoolId = requireSessionSchoolId(session);
    assertCan(session, 'discussion', 'read', 'school');

    const thread = await loadThread(threadId, schoolId);
    if (!thread) {
      return NextResponse.json({ ok: false, error: 'Thread not found' }, { status: 404 });
    }

    const rows = await db.discussionAttachment.findMany({
      where:   { threadId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true, fileKey: true, fileName: true, fileMimeType: true,
        fileSizeBytes: true, createdAt: true,
      },
    });

    return ok({ attachments: rows });
  });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> },
) {
  return handleError(async () => {
    const { threadId } = await params;
    const session  = await requireSession();
    const schoolId = requireSessionSchoolId(session);
    assertCan(session, 'discussion', 'write', 'own');

    const thread = await loadThread(threadId, schoolId);
    if (!thread) {
      return NextResponse.json({ ok: false, error: 'Thread not found' }, { status: 404 });
    }

    // Only thread author or moderators may attach files.
    const isAuthor = thread.authorId === session.sub;
    const canMod   = hasRole(session, 'teacher', 'school_admin', 'super_admin');
    if (!isAuthor && !canMod) {
      return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
    }

    const body = await parseBody(request, attachSchema);

    // The upload must belong to the same school. The uploader must be the
    // caller (admins and teachers may attach others' uploads).
    const upload = await db.uploadedFile.findFirst({
      where:  { id: body.uploadId, schoolId, isDeleted: false },
      select: {
        id: true, uploadedBy: true,
        filename: true, mimeType: true, sizeBytes: true, storageKey: true,
      },
    });
    if (!upload) {
      return NextResponse.json({ ok: false, error: 'Upload not found' }, { status: 404 });
    }
    if (upload.uploadedBy !== session.sub && !canMod) {
      return NextResponse.json(
        { ok: false, error: 'You can only attach uploads you created' },
        { status: 403 },
      );
    }

    const attachment = await db.discussionAttachment.create({
      data: {
        threadId,
        fileKey:       upload.storageKey,
        fileName:      upload.filename,
        fileMimeType:  upload.mimeType,
        fileSizeBytes: upload.sizeBytes,
      },
      select: {
        id: true, fileKey: true, fileName: true, fileMimeType: true,
        fileSizeBytes: true, createdAt: true,
      },
    });

    await audit({
      schoolId,
      actorId:  session.sub,
      targetId: threadId,
      resource: 'discussion_attachment',
      action:   'create',
      diff:     { after: { attachmentId: attachment.id, uploadId: upload.id } },
    });

    return created(attachment);
  });
}
