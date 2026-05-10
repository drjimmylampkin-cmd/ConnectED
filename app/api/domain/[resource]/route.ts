import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { created, handleError, ok } from '@/lib/api/response';
import { createDomainRecord, listDomainRecords } from '@/lib/domain/service';

export const runtime = 'nodejs';

export async function GET(request: NextRequest, { params }: { params: Promise<{ resource: string }> }) {
  return handleError(async () => {
    const session = await requireSession();
    const { resource } = await params;
    const result = await listDomainRecords(resource, session, request.nextUrl.searchParams);
    return ok(result);
  });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ resource: string }> }) {
  return handleError(async () => {
    const session = await requireSession();
    const { resource } = await params;
    const body = await request.json().catch(() => {
      throw new z.ZodError([{ code: 'custom', path: [], message: 'Invalid JSON body' }]);
    });
    const result = await createDomainRecord(resource, session, body, request);
    return created(result);
  });
}
