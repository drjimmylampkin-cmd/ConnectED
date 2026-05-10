const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const CSRF_EXEMPT_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/refresh',
  '/api/auth/logout',
  '/api/health',
  '/api/analytics/events',
]);

export interface CsrfValidationInput {
  method: string;
  pathname: string;
  origin?: string | null;
  referer?: string | null;
  requestOrigin: string;
  configuredAppUrl?: string | null;
}

export function isMutatingApiRequest(method: string, pathname: string): boolean {
  return pathname.startsWith('/api/') && MUTATING_METHODS.has(method.toUpperCase());
}

function safeOrigin(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export function expectedCsrfOrigin(requestOrigin: string, configuredAppUrl?: string | null): string {
  return safeOrigin(configuredAppUrl) ?? safeOrigin(requestOrigin) ?? requestOrigin;
}

export function validateCsrfOrigin(input: CsrfValidationInput): { ok: true } | { ok: false; reason: string } {
  if (!isMutatingApiRequest(input.method, input.pathname)) return { ok: true };
  if (CSRF_EXEMPT_PATHS.has(input.pathname)) return { ok: true };

  const suppliedOrigin = safeOrigin(input.origin) ?? safeOrigin(input.referer);
  if (!suppliedOrigin) return { ok: true };

  const allowedOrigin = expectedCsrfOrigin(input.requestOrigin, input.configuredAppUrl);
  if (suppliedOrigin !== allowedOrigin) {
    return { ok: false, reason: 'CSRF check failed' };
  }
  return { ok: true };
}
