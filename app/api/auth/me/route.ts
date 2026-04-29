/**
 * GET /api/auth/me
 *
 * Returns the current user's session data. Used by the client-side
 * SessionProvider to hydrate auth state without a full page reload.
 */

import { NextResponse } from 'next/server';
import { getActiveSession } from '@/lib/auth/session';

export async function GET(): Promise<NextResponse> {
  const session = await getActiveSession();

  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  return NextResponse.json({ user: session });
}
