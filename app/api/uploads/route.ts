import { NextRequest, NextResponse } from 'next/server';
import { requireSession, AuthError } from '@/lib/auth/session';
import { rateLimit } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';
import { ok, err } from '@/lib/api/response';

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

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession();

    // H6: Rate limit uploads per user
    const rl = await rateLimit('upload', session.sub, { limit: 10, windowSec: 3600 });
    if (!rl.allowed) {
      return NextResponse.json(err('Upload rate limit exceeded. Try again later.'), {
        status: 429,
        headers: { 'Retry-After': String(rl.resetAt - Math.floor(Date.now() / 1000)) },
      });
    }

    const contentType = req.headers.get('content-type') ?? '';
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json(err('Expected multipart/form-data'), { status: 400 });
    }

    // H4: Reject oversized uploads before parsing the body
    const contentLength = req.headers.get('content-length');
    if (contentLength && parseInt(contentLength, 10) > MAX_FILE_BYTES) {
      return NextResponse.json(
        err(`Request too large. Maximum size is ${MAX_FILE_BYTES / 1024 / 1024} MB`),
        { status: 413 },
      );
    }

    const formData = await req.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(err('No file field in form data'), { status: 400 });
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(err(`File too large. Maximum size is ${MAX_FILE_BYTES / 1024 / 1024} MB`), { status: 413 });
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(err('File type not allowed'), { status: 415 });
    }

    // In production: stream to S3/R2/GCS
    // const buffer = Buffer.from(await file.arrayBuffer());
    // const key = `schools/${session.schoolId}/uploads/${session.sub}/${Date.now()}-${file.name}`;
    // await s3Client.send(new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key, Body: buffer, ContentType: file.type }));
    // const url = `https://${process.env.CDN_HOST}/${key}`;

    // Demo: return a mock URL
    const mockKey = `schools/${session.schoolId}/uploads/${session.sub}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const mockUrl = `/uploads/${mockKey}`;

    // Persist file metadata
    try {
      const { db } = await import('@/lib/db');
      await db.uploadedFile.create({
        data: {
          schoolId: session.schoolId,
          uploadedBy: session.sub,
          filename: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          storageKey: mockKey,
          url: mockUrl,
        },
      });
    } catch (e) {
      // H3: Log metadata write failure (non-fatal — upload succeeded)
      logger.warn('Failed to persist upload metadata', {
        userId: session.sub,
        filename: file.name,
        error: e instanceof Error ? e.message : String(e),
      });
    }

    return ok({
      url: mockUrl,
      filename: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      key: mockKey,
    }, 201);
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json(err(e.message), { status: e.statusCode });
    }
    // M4: Return generic message — never leak internal error details
    logger.error('Upload failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Upload failed'), { status: 500 });
  }
}
