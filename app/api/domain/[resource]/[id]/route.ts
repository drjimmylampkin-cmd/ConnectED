import { NextRequest } from 'next/server';
import { z } from 'zod';
import { noContent, handleError, ok } from '@/lib/api/response';
import { requireSession } from '@/lib/auth/session';
import { deleteDomainRecord, getDomainRecord, updateDomainRecord } from '@/lib/domain/service';

export const runtime = 'nodejs';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ resource: string; id: string }> }) {
  return handleError(async () => {
    const session = await requireSession();
    const { resource, id } = await params;
    const item = await getDomainRecord(resource, id, session);
    return ok(item);
  });
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ resource: string; id: string }> }) {
  return handleError(async () => {
    const session = await requireSession();
    const { resource, id } = await params;
    const body = await request.json().catch(() => {
      throw new z.ZodError([{ code: 'custom', path: [], message: 'Invalid JSON body' }]);
    });
    const item = await updateDomainRecord(resource, id, session, body, request);
    return ok(item);
  });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ resource: string; id: string }> }) {
  return handleError(async () => {
    const session = await requireSession();
    const { resource, id } = await params;
    await deleteDomainRecord(resource, id, session, request);
    return noContent();
  });
}
