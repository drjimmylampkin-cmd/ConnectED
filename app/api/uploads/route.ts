export const runtime = 'nodejs';
/**
 * POST /api/uploads
 * Returns a presigned S3 PUT URL so the client can upload directly to S3.
 * Falls back to a local mock URL in development or when S3 SDK is unavailable.
 */
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { parseBody } from '@/lib/api/validate';
import { handleError, ok } from '@/lib/api/response';

const uploadSchema = z.object({
  filename:    z.string().min(1).max(256),
  contentType: z.string().max(128),
  context:     z.enum(['submission', 'content', 'avatar', 'assignment']).default('submission'),
  contextId:   z.string().optional(),
});

const isDev = () =>
  process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

export async function POST(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    const body    = await parseBody(req, uploadSchema);

    const key = `uploads/${session.schoolId ?? 'shared'}/${body.context}/${session.sub}/${Date.now()}-${body.filename}`;

    // Development / demo: return a mock presigned URL
    if (isDev() || !process.env.AWS_S3_BUCKET) {
      return ok({
        key,
        uploadUrl: `/api/uploads/mock?key=${encodeURIComponent(key)}`,
        publicUrl: `/mock-files/${encodeURIComponent(body.filename)}`,
        expiresIn: 3600,
      });
    }

    // Production: generate presigned URL via AWS SDK
    try {
      const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3');
      const { getSignedUrl }               = await import('@aws-sdk/s3-request-presigner');

      const s3 = new S3Client({
        region:      process.env.AWS_REGION ?? 'us-east-1',
        credentials: process.env.AWS_ACCESS_KEY_ID ? {
          accessKeyId:     process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? '',
        } : undefined,
      });

      const command = new PutObjectCommand({
        Bucket:               process.env.AWS_S3_BUCKET,
        Key:                  key,
        ContentType:          body.contentType,
        ServerSideEncryption: 'AES256',
        // Limit upload size to 50MB server-side
        ContentLengthRange:   [1, 50 * 1024 * 1024] as unknown as undefined,
      });

      const uploadUrl  = await getSignedUrl(s3, command, { expiresIn: 3600 });
      const bucketHost = process.env.AWS_S3_CUSTOM_DOMAIN
        ?? `${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION ?? 'us-east-1'}.amazonaws.com`;

      return ok({
        key,
        uploadUrl,
        publicUrl: `https://${bucketHost}/${key}`,
        expiresIn: 3600,
      });
    } catch (err) {
      // AWS SDK not installed or credentials misconfigured
      console.error('[uploads] S3 presign failed:', err);
      return NextResponse.json(
        { error: 'File upload service is unavailable. Contact your administrator.' },
        { status: 503 },
      );
    }
  });
}

// In-memory upload registry (for dev mode — tracks what's been uploaded)
const UPLOAD_REGISTRY: Array<{
  id: string; filename: string; contentType: string;
  context: string; contextId: string | undefined;
  uploadedBy: string; url: string; createdAt: string;
}> = [];

export async function GET(req: NextRequest) {
  return handleError(async () => {
    const { requireSession } = await import('@/lib/auth/session');
    const session = await requireSession();

    const url       = new URL(req.url);
    const context   = url.searchParams.get('context');
    const contextId = url.searchParams.get('contextId');

    const uploads = UPLOAD_REGISTRY.filter(u =>
      u.uploadedBy === session.sub &&
      (!context   || u.context   === context)   &&
      (!contextId || u.contextId === contextId),
    );

    return ok({ uploads, total: uploads.length });
  });
}
