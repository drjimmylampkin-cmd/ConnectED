import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { assertCan, hasRole } from '@/lib/rbac/check';
import { getMockStudentDashboard } from '@/lib/analytics/dashboard';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'analytics', 'read', 'own');

    // Teachers/admins can request any student's dashboard; students only their own
    const { searchParams } = new URL(req.url);
    let targetStudentId = searchParams.get('studentId') ?? session.sub;

    if (targetStudentId !== session.sub) {
      if (!hasRole(session, 'teacher', 'school_admin', 'super_admin', 'counselor', 'parent')) {
        return NextResponse.json(err('Forbidden'), { status: 403 });
      }
    }

    const data = getMockStudentDashboard(targetStudentId);
    return ok(data);
  } catch (e) {
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
