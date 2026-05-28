import { NextRequest, NextResponse } from 'next/server';
import { ok, err, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { getStorageAdapter, buildStorageKey } from '@/lib/storage';
import { magicMatches } from '@/lib/storage/sniff';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg', 'image/png', 'image/gif', 'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'video/mp4', 'video/webm',
  'audio/mpeg', 'audio/wav',
]);

const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB
const SNIFF_BYTES    = 16;

export async function POST(req: NextRequest): Promise<NextResponse> {
  return handleError(async () => {
    const guarded = await guardRoute(req, {
      resource: 'upload',
      action: 'write',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'upload',
      rateLimitMax: 10,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;
    const { schoolId, session } = guarded.ctx;

    const contentType = req.headers.get('content-type') ?? '';
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json(err('Expected multipart/form-data'), { status: 400 });
    }

    const contentLength = req.headers.get('content-length');
    if (contentLength && parseInt(contentLength, 10) > MAX_FILE_BYTES) {
      return NextResponse.json(
        err(`Request too large. Maximum size is ${MAX_FILE_BYTES / 1024 / 1024} MB`),
        { status: 413 },
      );
    }

    const formData = await req.formData();
    const file     = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(err('No file field in form data'), { status: 400 });
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(err(`File too large. Maximum size is ${MAX_FILE_BYTES / 1024 / 1024} MB`), { status: 413 });
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(err('File type not allowed'), { status: 415 });
    }

    const buffer = new Uint8Array(await file.arrayBuffer());

    // Magic-byte sniff: reject when the actual file format does not match
    // the claimed mime type. Plain text and MP3 have no fixed magic and
    // pass through as best-effort.
    if (!magicMatches(file.type, buffer.slice(0, SNIFF_BYTES))) {
      return NextResponse.json(err('File contents do not match declared type'), { status: 415 });
    }

    const storage   = getStorageAdapter();
    const key       = buildStorageKey({ schoolId, userId: session.sub, filename: file.name });
    const putResult = await storage.put({ key, body: buffer, contentType: file.type });

    const row = await db.uploadedFile.create({
      data: {
        schoolId,
        uploadedBy:      session.sub,
        filename:        file.name,
        mimeType:        file.type,
        sizeBytes:       BigInt(file.size),
        storageProvider: putResult.provider,
        storageKey:      putResult.storageKey,
        // For S3 the adapter returns the public URL; for local we use the
        // GET /api/uploads/<id> route so callers don't need to know the
        // server's filesystem layout.
        url:             putResult.provider === 's3' ? putResult.url : '',
      },
      select: { id: true, url: true, storageProvider: true },
    });

    const finalUrl =
      row.storageProvider === 's3' ? row.url : `/api/uploads/${row.id}`;

    if (row.storageProvider !== 's3') {
      // Persist the route-relative URL once we know the row id.
      await db.uploadedFile.update({
        where: { id: row.id },
        data:  { url: finalUrl },
      });
    }

    return ok({
      id:        row.id,
      url:       finalUrl,
      filename:  file.name,
      mimeType:  file.type,
      sizeBytes: file.size,
      key:       putResult.storageKey,
      provider:  putResult.provider,
    }, 201);
  });
}
