import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { assertCan, hasRole } from '@/lib/rbac/check';
import { getStudentDashboard, getMockStudentDashboard } from '@/lib/analytics/dashboard';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';
import { writeAuditLog } from '@/lib/audit';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'analytics', 'read', 'own');

    const { searchParams } = new URL(req.url);
    const targetStudentId = searchParams.get('studentId') ?? session.sub;

    if (targetStudentId !== session.sub) {
      if (!hasRole(session, 'teacher', 'school_admin', 'super_admin', 'counselor', 'parent')) {
        return NextResponse.json(err('Forbidden'), { status: 403 });
      }
    }

    if (!session.schoolId) {
      return NextResponse.json(err('No active school context'), { status: 403 });
    }

    // FERPA: log all access to student data
    if (targetStudentId !== session.sub) {
      await writeAuditLog({
        schoolId: session.schoolId,
        actorId: session.sub,
        targetId: targetStudentId,
        resource: 'student_dashboard',
        action: 'read',
        request: req,
      });
    }

    try {
      const data = await getStudentDashboard(targetStudentId, session.schoolId);
      return ok(data);
    } catch (e) {
      logger.warn('Student dashboard real query failed', {
        studentId: targetStudentId,
        schoolId: session.schoolId,
        error: e instanceof Error ? e.message : String(e),
      });

      // Fallback to mock data only when demo mode is explicitly enabled.
      // Gating on NEXT_PUBLIC_DEMO_MODE (vs NODE_ENV !== 'production') keeps
      // dev/staging/preview/test honest about broken queries, and lib/env.ts
      // already blocks demo mode in production unless DEMO_MODE_BREAK_GLASS
      // is set.
      if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
        return ok(getMockStudentDashboard(targetStudentId));
      }

      return NextResponse.json(err('Dashboard data unavailable'), { status: 503 });
    }
  } catch (e) {
    logger.error('Student dashboard request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
