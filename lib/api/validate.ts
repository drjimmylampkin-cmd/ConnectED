/**
 * Runtime request validation with Zod.
 * Returns parsed data or throws a descriptive BadRequestError.
 */

import { z, ZodSchema } from 'zod';

export class ValidationError extends Error {
  readonly statusCode = 400;
  constructor(public readonly issues: z.ZodIssue[]) {
    super('Validation failed');
    this.name = 'ValidationError';
  }
  get message(): string {
    return this.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; ');
  }
}

export function validate<T>(schema: ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) throw new ValidationError(result.error.issues);
  return result.data;
}

/** Parse and validate the JSON body of a NextRequest. */
export async function parseBody<T>(
  request: Request,
  schema: ZodSchema<T>,
): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ValidationError([{ code: 'custom', message: 'Invalid JSON body', path: [] }]);
  }
  return validate(schema, raw);
}

/** Parse and validate URL search params as an object. */
export function parseQuery<T>(
  searchParams: URLSearchParams,
  schema: ZodSchema<T>,
): T {
  const obj: Record<string, string> = {};
  searchParams.forEach((v, k) => { obj[k] = v; });
  return validate(schema, obj);
}

// ─── common schemas ──────────────────────────────────────────────────────────

export const uuidSchema = z.string().uuid();

export const paginationSchema = z.object({
  page:  z.coerce.number().int().min(1).default(1).transform(v => v ?? 1),
  limit: z.coerce.number().int().min(1).max(100).default(25).transform(v => v ?? 25),
});

export type Pagination = { page: number; limit: number };

export function paginate(total: number, page: number, limit: number) {
  return {
    total,
    page,
    limit,
    pages: Math.ceil(total / limit),
    hasNext: page * limit < total,
    hasPrev: page > 1,
  };
}
