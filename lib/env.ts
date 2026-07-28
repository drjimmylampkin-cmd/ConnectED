/**
 * Startup environment validation.
 *
 * Import this module in app/layout.tsx (or any server entry point) so
 * missing / malformed env vars surface at boot, not at runtime.
 *
 * Usage:
 *   import '@/lib/env';   // throws at module-load time if validation fails
 *
 * Add new required vars here as the application grows.
 */

interface EnvVar {
  name:     string;
  required: boolean;
  validate?: (v: string) => boolean;
  hint:     string;
}

const booleanValue = (v: string) => v === 'true' || v === 'false';
const nonEmpty = (v: string) => v.trim().length > 0;

const VARS: EnvVar[] = [
  {
    name: 'DATABASE_URL',
    required: true,
    validate: (v) => v.startsWith('postgresql://') || v.startsWith('postgres://'),
    hint: 'Must be a valid PostgreSQL connection string.',
  },
  {
    name: 'JWT_SECRET',
    required: true,
    validate: (v) => v.length >= 32,
    hint: 'Must be at least 32 characters. Generate with: openssl rand -hex 32',
  },
  {
    name: 'JWT_KEY_ID',
    required: false,
    validate: nonEmpty,
    hint: 'Optional key identifier reserved for future asymmetric JWT signing.',
  },
  {
    name: 'ENCRYPTION_KEY',
    required: true,
    validate: (v) => /^[0-9a-f]{64}$/i.test(v),
    hint: 'Must be a 64-character hex string (32 bytes). Generate with: openssl rand -hex 32',
  },
  {
    name: 'NEXTAUTH_URL',
    required: process.env.NODE_ENV === 'production',
    validate: (v) => v.startsWith('https://') || v.startsWith('http://'),
    hint: 'Must be the canonical app URL (e.g. https://connected.example.com).',
  },
  {
    name: 'REDIS_URL',
    required: false,
    validate: (v) => v.startsWith('redis://') || v.startsWith('rediss://'),
    hint: 'Optional outside production. Required in production. Format: redis[s]://[:password@]host[:port]',
  },
  {
    name: 'NEXT_PUBLIC_DEMO_MODE',
    required: false,
    validate: booleanValue,
    hint: 'Must be true or false. Production must not enable demo mode unless DEMO_MODE_BREAK_GLASS=true.',
  },
  {
    name: 'CONNECTED_DEMO_MODE',
    required: false,
    validate: booleanValue,
    hint: 'Server-side demo toggle. Must be true or false. Keep false in production.',
  },
  {
    name: 'DEMO_MODE_BREAK_GLASS',
    required: false,
    validate: booleanValue,
    hint: 'Must be true or false. Only use true for explicitly approved production demonstrations.',
  },
  {
    name: 'AI_FEATURES_ENABLED',
    required: false,
    validate: booleanValue,
    hint: 'Must be true or false.',
  },
  {
    name: 'ANTHROPIC_MODEL',
    required: false,
    validate: nonEmpty,
    hint: 'Optional Anthropic model name.',
  },
  {
    name: 'OPENAI_MODEL',
    required: false,
    validate: nonEmpty,
    hint: 'Optional OpenAI model name.',
  },
  {
    name: 'JWT_ALG',
    required: false,
    validate: (v) => v === 'HS256' || v === 'RS256',
    hint: 'Must be HS256 or RS256.',
  },
  {
    name: 'JWT_KEY_ID',
    required: process.env.JWT_ALG === 'RS256',
    validate: (v) => v.length > 0,
    hint: 'Required when JWT_ALG=RS256.',
  },
  {
    name: 'JWT_PRIVATE_KEY_PEM',
    required: process.env.JWT_ALG === 'RS256',
    validate: (v) => v.includes('BEGIN PRIVATE KEY'),
    hint: 'Required when JWT_ALG=RS256.',
  },
  {
    name: 'JWT_PUBLIC_KEY_PEM',
    required: process.env.JWT_ALG === 'RS256',
    validate: (v) => v.includes('BEGIN PUBLIC KEY'),
    hint: 'Required when JWT_ALG=RS256.',
  },
  {
    name: 'STORAGE_PROVIDER',
    required: process.env.NODE_ENV === 'production',
    validate: (v) => ['s3', 'gcs', 'azure', 'local'].includes(v),
    hint: 'Production should use s3, gcs, or azure; local is only acceptable for single-node pilots.',
  },
];

function validateEnv(): void {
  // Only validate server-side
  if (typeof window !== 'undefined') return;

  // Skip during `next build`. Next.js imports server modules to collect page
  // data at build time, but build machines legitimately lack runtime-only
  // secrets (REDIS_URL, ENCRYPTION_KEY, etc.). Validation still runs at server
  // boot (`next start` / runtime), which is where a misconfiguration matters.
  const isBuildPhase = process.env.NEXT_PHASE === 'phase-production-build';
  const skipRequested = process.env.SKIP_ENV_VALIDATION === 'true';

  // The explicit bypass is for tooling/codegen only. Refuse it on a production
  // *runtime* boot so a stray SKIP_ENV_VALIDATION=true can never let a server
  // start with missing or malformed secrets that would only fail deep at
  // runtime. The build phase is exempt — it has its own legitimate skip below.
  if (skipRequested && !isBuildPhase && process.env.NODE_ENV === 'production') {
    throw new Error(
      'SKIP_ENV_VALIDATION=true is not allowed in production. ' +
      'Remove it so DATABASE_URL, JWT_SECRET, ENCRYPTION_KEY, etc. are validated at boot.',
    );
  }

  if (isBuildPhase || skipRequested) {
    // Surface the skip so a misconfigured deploy/CI step is visible in logs
    // rather than silently bypassing validation.
    console.warn(
      `[env] validation skipped (${isBuildPhase ? 'next build phase' : 'SKIP_ENV_VALIDATION=true'})`,
    );
    return;
  }

  const errors: string[] = [];

  for (const v of VARS) {
    const val = process.env[v.name];

    if (!val) {
      if (v.required) errors.push(`  Missing: ${v.name} — ${v.hint}`);
      continue;
    }

    if (v.validate && !v.validate(val)) {
      errors.push(`  Invalid: ${v.name} — ${v.hint}`);
    }
  }

  const demoModeEnabled = process.env.NEXT_PUBLIC_DEMO_MODE === 'true' || process.env.CONNECTED_DEMO_MODE === 'true';
  if (process.env.NODE_ENV === 'production' && demoModeEnabled && process.env.DEMO_MODE_BREAK_GLASS !== 'true') {
    errors.push('  Invalid: demo mode — cannot be true in production without DEMO_MODE_BREAK_GLASS=true.');
  }

  if (process.env.NODE_ENV === 'production' && !process.env.REDIS_URL) {
    errors.push('  Missing: REDIS_URL — required in production for rate limiting, queues, and background jobs.');
  }

  if (process.env.NODE_ENV === 'production' && process.env.NEXTAUTH_URL?.startsWith('http://') && !process.env.NEXTAUTH_URL.startsWith('http://localhost')) {
    errors.push('  Invalid: NEXTAUTH_URL — production must use https:// except localhost smoke tests.');
  }

  if (
    process.env.AI_FEATURES_ENABLED === 'true' &&
    !process.env.ANTHROPIC_API_KEY &&
    !process.env.OPENAI_API_KEY
  ) {
    errors.push('  Missing: ANTHROPIC_API_KEY or OPENAI_API_KEY — required when AI_FEATURES_ENABLED=true.');
  }

  if (errors.length > 0) {
    const msg = ['', '❌  Environment validation failed:', ...errors, ''].join('\n');
    throw new Error(msg);
  }
}

// Run once at import time
validateEnv();
