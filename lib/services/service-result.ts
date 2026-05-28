/**
 * Service-layer result helper.
 *
 * Services return ServiceResult<T> instead of throwing for expected error
 * cases (validation, not-found, forbidden, conflict). Routes call
 * unwrapServiceResult() to convert errors into thrown Errors with a
 * statusCode that handleError() in @/lib/api/response will surface.
 */

export type ServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

export function serviceOk<T>(data: T): ServiceResult<T> {
  return { ok: true, data };
}

export function serviceErr(status: number, error: string): ServiceResult<never> {
  return { ok: false, status, error };
}

export function unwrapServiceResult<T>(result: ServiceResult<T>): T {
  if (!result.ok) {
    const error = new Error(result.error);
    (error as Error & { statusCode?: number }).statusCode = result.status;
    throw error;
  }
  return result.data;
}
