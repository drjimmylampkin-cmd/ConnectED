/**
 * Next.js Instrumentation Hook
 * https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
 *
 * Runs once when the server starts (both Node.js and Edge runtimes).
 * Used to validate environment variables and initialise observability.
 */

export async function register() {
  // Only run the heavy checks in the Node.js runtime (not Edge)
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { assertEnv } = await import('@/lib/config/env');
    assertEnv();
  }
}
