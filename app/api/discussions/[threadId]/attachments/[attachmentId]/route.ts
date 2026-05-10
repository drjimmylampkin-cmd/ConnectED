/**
 * DELETE /api/discussions/[threadId]/attachments/[attachmentId]
 *
 * Removes a thread attachment binding. Does not delete the underlying
 * UploadedFile — uploads have their own retention. Allowed for the thread
 * author, the original uploader, or a moderator (teacher/school_admin/super_admin).
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { assertCan, hasRole } from '@/lib/rbac/check';
import { requireSessionSchoolId } from '@/lib/tenant';
import { noContent, handleError } from '@/lib/api/response';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit/log';

export const runtime = 'nodejs';

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ threadId: string; attachmentId: string }> },
) {
  return handleError(async () => {
    const { threadId, attachmentId } = await params;
    const session  = await requireSession();
    const schoolId = requireSessionSchoolId(session);
    assertCan(session, 'discussion', 'write', 'own');

    const attachment = await db.discussionAttachment.findFirst({
      where: { id: attachmentId, threadId },
      select: {
        id: true, fileKey: true,
        thread: { select: { authorId: true, schoolId: true, isDeleted: true } },
      },
    });
    if (!attachment) {
      return NextResponse.json({ ok: false, error: 'Attachment not found' }, { status: 404 });
    }
    const t = (attachment as { thread: { authorId: string; schoolId: string; isDeleted: boolean } }).thread;
    if (t.schoolId !== schoolId || t.isDeleted) {
      return NextResponse.json({ ok: false, error: 'Attachment not found' }, { status: 404 });
    }

    const canMod = hasRole(session, 'teacher', 'school_admin', 'super_admin');
    if (t.authorId !== session.sub && !canMod) {
      return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
    }

    await db.discussionAttachment.delete({ where: { id: attachmentId } });

    await audit({
      schoolId,
      actorId:  session.sub,
      targetId: threadId,
      resource: 'discussion_attachment',
      action:   'delete',
      diff:     { before: { attachmentId, fileKey: attachment.fileKey } },
    });

    return noContent();
  });
}
