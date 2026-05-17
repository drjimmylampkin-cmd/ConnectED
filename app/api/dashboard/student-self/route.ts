import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getMockStudentSelfDashboard } from '@/lib/analytics/k12-dashboards';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });
    return ok(getMockStudentSelfDashboard());
  } catch (e) {
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
