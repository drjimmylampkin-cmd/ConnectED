/**
 * Graceful SIGTERM handler for container scale-down.
 *
 * Import once in a server-only entry point (e.g. app/layout.tsx server block).
 * On SIGTERM the process stops accepting new work, waits for in-flight
 * requests to drain (up to SHUTDOWN_TIMEOUT_MS), then exits cleanly so
 * Kubernetes does not have to SIGKILL it.
 */

const SHUTDOWN_TIMEOUT_MS = parseInt(process.env.SHUTDOWN_TIMEOUT_MS ?? '10000', 10);

let shuttingDown = false;

export function isShuttingDown(): boolean {
  return shuttingDown;
}

if (typeof process !== 'undefined' && process.env.NEXT_RUNTIME !== 'edge') {
  process.on('SIGTERM', async () => {
    if (shuttingDown) return;
    shuttingDown = true;

    console.log('[shutdown] SIGTERM received — draining in-flight requests...');

    // Disconnect Prisma to release DB connection pool
    try {
      const { db } = await import('@/lib/db');
      await db.$disconnect();
    } catch {
      // best-effort
    }

    // Give in-flight requests time to complete
    await new Promise<void>((resolve) => setTimeout(resolve, SHUTDOWN_TIMEOUT_MS));

    console.log('[shutdown] Clean exit');
    process.exit(0);
  });
}
