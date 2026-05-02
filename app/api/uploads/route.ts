import { NextRequest, NextResponse } from 'next/server';
import { requireSession, AuthError } from '@/lib/auth/session';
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

    const contentType = req.headers.get('content-type') ?? '';
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json(err('Expected multipart/form-data'), { status: 400 });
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
      return NextResponse.json(err(`File type "${file.type}" is not allowed`), { status: 415 });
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
    } catch {
      // Non-fatal if DB write fails (schema may not have UploadedFile yet)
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
    const message = e instanceof Error ? e.message : 'Internal server error';
    return NextResponse.json(err(message), { status: 500 });
  }
}
