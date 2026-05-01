export const runtime = 'nodejs';

/**
 * POST /api/lti  — LTI 1.3 launch handler (demo/stub implementation).
 *
 * In production this would validate the signed JWT from the LTI platform
 * using the platform's JWKS endpoint and exchange it for a ConnectED session.
 * This stub validates required claims and returns a launch context so the
 * client can redirect the user to the correct resource.
 *
 * GET /api/lti   — OIDC login initiation (third-party login prompt).
 *                  Returns the platform login URL the browser should redirect to.
 */

import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { ok, badRequest, handleError } from '@/lib/api/response';

// ─── OIDC login initiation ────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const url        = request.nextUrl;
    const iss        = url.searchParams.get('iss');
    const loginHint  = url.searchParams.get('login_hint');
    const targetLink = url.searchParams.get('target_link_uri');

    if (!iss || !loginHint) {
      return badRequest('Missing required OIDC parameters: iss, login_hint');
    }

    // In production: look up platform config by iss, build signed auth request
    const authUrl = new URL(`${process.env.LTI_PLATFORM_AUTH_URL ?? 'https://platform.example.edu/auth'}`);
    authUrl.searchParams.set('scope',         'openid');
    authUrl.searchParams.set('response_type', 'id_token');
    authUrl.searchParams.set('client_id',     process.env.LTI_CLIENT_ID ?? 'connected-lms');
    authUrl.searchParams.set('redirect_uri',  targetLink ?? `${url.origin}/api/lti`);
    authUrl.searchParams.set('login_hint',    loginHint);
    authUrl.searchParams.set('nonce',         crypto.randomUUID());
    authUrl.searchParams.set('state',         crypto.randomUUID());

    return ok({ loginUrl: authUrl.toString() });
  });
}

// ─── LTI launch ──────────────────────────────────────────────────────────────

const launchSchema = z.object({
  id_token: z.string().min(1),
  state:    z.string().optional(),
});

export async function POST(request: NextRequest) {
  return handleError(async () => {
    let body: Record<string, string>;
    try {
      const text = await request.text();
      body = Object.fromEntries(new URLSearchParams(text));
    } catch {
      return badRequest('Invalid form body');
    }

    const parsed = launchSchema.safeParse(body);
    if (!parsed.success) return badRequest('Missing id_token');

    // In production: verify JWT signature against platform JWKS, validate claims
    // For demo mode: decode without verification and extract claims
    let claims: Record<string, unknown>;
    try {
      const [, payload] = parsed.data.id_token.split('.');
      claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    } catch {
      return badRequest('Malformed id_token');
    }

    // Required LTI 1.3 claims
    const sub         = claims['sub'] as string | undefined;
    const email       = claims['email'] as string | undefined;
    const givenName   = claims['given_name'] as string | undefined;
    const familyName  = claims['family_name'] as string | undefined;
    const roles       = (claims['https://purl.imsglobal.org/spec/lti/claim/roles'] as string[] | undefined) ?? [];
    const resourceId  = (claims['https://purl.imsglobal.org/spec/lti/claim/resource_link'] as { id?: string } | undefined)?.id;
    const contextId   = (claims['https://purl.imsglobal.org/spec/lti/claim/context'] as { id?: string; title?: string } | undefined);

    if (!sub || !email) return badRequest('id_token missing required claims: sub, email');

    const isInstructor = roles.some(r =>
      r.includes('Instructor') || r.includes('TeachingAssistant'),
    );

    return ok({
      ltiSub:      sub,
      email,
      givenName:   givenName ?? '',
      familyName:  familyName ?? '',
      role:        isInstructor ? 'teacher' : 'student',
      resourceId,
      courseId:    contextId?.id,
      courseTitle: contextId?.title,
      redirectTo:  isInstructor ? '/teacher' : '/student',
    });
  });
}
