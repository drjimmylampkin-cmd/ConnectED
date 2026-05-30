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
    hint: 'Optional. Required for rate-limiting. Format: redis[s]://[:password@]host[:port]',
  },
  {
    name: 'NEXT_PUBLIC_DEMO_MODE',
    required: false,
    validate: (v) => v === 'true' || v === 'false',
    hint: 'Must be true or false. Production must not enable demo mode unless DEMO_MODE_BREAK_GLASS=true.',
  },
  {
    name: 'AI_FEATURES_ENABLED',
    required: false,
    validate: (v) => v === 'true' || v === 'false',
    hint: 'Must be true or false.',
  },
  {
    name: 'ANTHROPIC_MODEL',
    required: false,
    validate: (v) => v.length > 0,
    hint: 'Optional Anthropic model name.',
  },
  {
    name: 'OPENAI_MODEL',
    required: false,
    validate: (v) => v.length > 0,
    hint: 'Optional OpenAI model name.',
  },
];

function validateEnv(): void {
  // Only validate server-side
  if (typeof window !== 'undefined') return;

  // Skip during `next build`. Next.js imports server modules to collect page
  // data at build time, but build machines legitimately lack runtime-only
  // secrets (REDIS_URL, ENCRYPTION_KEY, etc.). Validation still runs at server
  // boot (`next start` / runtime), which is where a misconfiguration matters.
  // Set SKIP_ENV_VALIDATION=true to bypass explicitly (e.g. tooling/codegen).
  if (
    process.env.NEXT_PHASE === 'phase-production-build' ||
    process.env.SKIP_ENV_VALIDATION === 'true'
  ) {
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

  if (
    process.env.NODE_ENV === 'production' &&
    process.env.NEXT_PUBLIC_DEMO_MODE === 'true' &&
    process.env.DEMO_MODE_BREAK_GLASS !== 'true'
  ) {
    errors.push('  Invalid: NEXT_PUBLIC_DEMO_MODE — cannot be true in production without DEMO_MODE_BREAK_GLASS=true.');
  }

  if (process.env.NODE_ENV === 'production' && !process.env.REDIS_URL) {
    errors.push('  Missing: REDIS_URL — required in production for rate limiting, queues, and background jobs.');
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
