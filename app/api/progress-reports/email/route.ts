/** POST /api/progress-reports/email — send report to guardian */
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';

export const runtime = 'nodejs';

const bodySchema = z.object({
  studentId: z.string().min(1),
  period:    z.string().min(1),
});

export async function POST(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'grade', 'read', 'school');
    const { studentId, period } = await parseBody(req, bodySchema);

    // In production, send email via transactional email service
    // For dev/demo, just acknowledge
    return ok({ queued: true, studentId, period });
  });
}
