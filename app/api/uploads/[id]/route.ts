/**
 * GET /api/uploads/[id]
 *
 * Streams an uploaded file's bytes. Serves only files persisted to the
 * `local` storage provider — S3-backed uploads return their CDN URL at
 * upload time and never hit this route.
 *
 * Tenant scoping: the caller must belong to the same school the file was
 * uploaded to. There is no public-link mode; this route requires a session.
 */

import { NextRequest, NextResponse } from 'next/server';
import { Readable } from 'node:stream';
import { requireSession, AuthError } from '@/lib/auth/session';
import { requireSessionSchoolId } from '@/lib/tenant';
import { db } from '@/lib/db';
import { getStorageAdapter } from '@/lib/storage';
import { logger } from '@/lib/logger';
import { err } from '@/lib/api/response';

export const runtime = 'nodejs';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id }   = await params;
    const session  = await requireSession();
    const schoolId = requireSessionSchoolId(session);

    const file = await db.uploadedFile.findFirst({
      where:  { id, schoolId, isDeleted: false },
      select: {
        storageProvider: true,
        storageKey:      true,
        mimeType:        true,
        filename:        true,
        sizeBytes:       true,
      },
    });
    if (!file) return NextResponse.json(err('File not found'), { status: 404 });

    if (file.storageProvider !== 'local') {
      // S3-backed files are served directly from the CDN. Return 400
      // rather than proxying through the app — proxying would defeat the
      // CDN and double the bandwidth bill.
      return NextResponse.json(err('Use the public URL for S3-backed files'), { status: 400 });
    }

    const storage = getStorageAdapter();
    const obj     = await storage.get(file.storageKey);

    // Convert Node Readable to Web ReadableStream when needed.
    const body =
      obj.body instanceof ReadableStream
        ? obj.body
        : Readable.toWeb(obj.body as Readable) as ReadableStream<Uint8Array>;

    return new NextResponse(body, {
      headers: {
        'Content-Type':        file.mimeType,
        'Content-Length':      String(file.sizeBytes),
        'Content-Disposition': `inline; filename="${file.filename.replace(/"/g, '')}"`,
        'Cache-Control':       'private, max-age=300',
      },
    });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json(err(e.message), { status: e.statusCode });
    }
    logger.error('Upload fetch failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Failed to fetch upload'), { status: 500 });
  }
}
