/**
 * Startup environment validation.
 *
 * Call `validateEnv()` once at the top of your Next.js instrumentation file
 * (instrumentation.ts) so the server fails fast with a clear error message
 * rather than crashing in production with a cryptic "undefined" error.
 *
 * Variables are categorised:
 *   - required  — server refuses to start without these
 *   - recommended — warning logged if absent (degraded functionality)
 */

interface EnvSpec {
  key: string;
  description: string;
  validate?: (value: string) => boolean;
  validationMessage?: string;
}

// ─── Required ────────────────────────────────────────────────────────────────

const REQUIRED: EnvSpec[] = [
  {
    key: 'JWT_SECRET',
    description: 'JWT signing secret (min 32 chars)',
    validate: (v) => v.length >= 32,
    validationMessage: 'JWT_SECRET must be at least 32 characters long',
  },
];

// ─── Recommended (warn, don't fail) ─────────────────────────────────────────

const RECOMMENDED: EnvSpec[] = [
  { key: 'DATABASE_URL',     description: 'PostgreSQL connection string — in-memory store used if absent' },
  { key: 'REDIS_URL',        description: 'Redis URL — in-memory job queues used if absent' },
  { key: 'ANTHROPIC_API_KEY', description: 'Anthropic API key — AI features disabled if absent' },
  { key: 'NEXT_PUBLIC_APP_URL', description: 'Public app URL — defaults to http://localhost:3000' },
];

// ─── Validation ──────────────────────────────────────────────────────────────

export interface EnvValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateEnv(): EnvValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // In test environments skip all validation
  if (process.env.NODE_ENV === 'test') {
    return { valid: true, errors: [], warnings: [] };
  }

  // Required checks
  for (const spec of REQUIRED) {
    const value = process.env[spec.key];
    if (!value) {
      errors.push(`Missing required env var: ${spec.key} — ${spec.description}`);
    } else if (spec.validate && !spec.validate(value)) {
      errors.push(spec.validationMessage ?? `Invalid value for ${spec.key}`);
    }
  }

  // Recommended checks (only warn in production)
  if (process.env.NODE_ENV === 'production') {
    for (const spec of RECOMMENDED) {
      if (!process.env[spec.key]) {
        warnings.push(`Missing recommended env var: ${spec.key} — ${spec.description}`);
      }
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

/**
 * Call at process startup. Throws in production if required vars are missing.
 * Logs warnings for recommended vars.
 */
export function assertEnv(): void {
  const result = validateEnv();

  for (const warning of result.warnings) {
    console.warn('[env]', warning);
  }

  if (!result.valid) {
    const msg = ['[env] Environment validation failed:', ...result.errors].join('\n  ');
    if (process.env.NODE_ENV === 'production') {
      throw new Error(msg);
    } else {
      // Dev/test: warn so the app still starts with defaults
      console.warn(msg);
    }
  }
}

// ─── Typed env accessor ───────────────────────────────────────────────────────

/**
 * Typed, validated access to specific env vars with fallbacks.
 * Import this instead of `process.env` directly in application code.
 */
export const env = {
  get jwtSecret(): string {
    return process.env.JWT_SECRET ?? 'dev-secret-change-me-in-production-32ch';
  },
  get databaseUrl(): string | undefined {
    return process.env.DATABASE_URL;
  },
  get redisUrl(): string | undefined {
    return process.env.REDIS_URL;
  },
  get anthropicApiKey(): string | undefined {
    return process.env.ANTHROPIC_API_KEY;
  },
  get appUrl(): string {
    return process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  },
  get nodeEnv(): string {
    return process.env.NODE_ENV ?? 'development';
  },
  get isProduction(): boolean {
    return process.env.NODE_ENV === 'production';
  },
  get isDevelopment(): boolean {
    return process.env.NODE_ENV === 'development';
  },
  get isDemoMode(): boolean {
    return process.env.NEXT_PUBLIC_DEMO_MODE === 'true' || process.env.NODE_ENV === 'development';
  },
  get internalWebhookSecret(): string | undefined {
    return process.env.INTERNAL_WEBHOOK_SECRET;
  },
};
