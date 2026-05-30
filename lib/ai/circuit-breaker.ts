/**
 * In-memory per-provider circuit-breaker.
 *
 * Sits in front of the AI provider chain inside generateValidatedJson.
 * When a provider produces `failureThreshold` consecutive failures, the
 * breaker opens and the provider is skipped for `cooldownMs`. After
 * cooldown, the breaker is half-open: the next attempt is allowed and
 * either closes the breaker on success or re-opens it on failure.
 *
 * State is module-level — each Node process has its own view, which is
 * acceptable because the breaker is a soft optimisation, not a
 * correctness invariant. A future improvement could move state into
 * Redis to coordinate across the fleet.
 *
 * The breaker only applies to provider-level failures
 * (AIProviderUnavailableError). Schema-validation failures from
 * generateValidatedJson should NOT count toward the trip threshold:
 * those indicate a prompt or response issue, not a provider outage.
 * Callers must opt in via `recordSuccess` / `recordProviderFailure`.
 */

import { logger } from '@/lib/logger';

export interface CircuitBreakerOptions {
  /** Consecutive failures within the rolling window that trip the breaker. */
  failureThreshold: number;
  /** Window (ms) over which consecutive failures are counted. */
  failureWindowMs: number;
  /** Time (ms) the breaker stays open before allowing a half-open probe. */
  cooldownMs: number;
}

export const DEFAULT_CIRCUIT_BREAKER_OPTIONS: CircuitBreakerOptions = {
  failureThreshold: 5,
  failureWindowMs: 60_000,
  cooldownMs: 30_000,
};

type BreakerStatus = 'closed' | 'open' | 'half_open';

interface BreakerState {
  status: BreakerStatus;
  consecutiveFailures: number;
  firstFailureAt: number | null;
  openedAt: number | null;
}

const state = new Map<string, BreakerState>();

let options: CircuitBreakerOptions = DEFAULT_CIRCUIT_BREAKER_OPTIONS;

export function configureCircuitBreaker(next: Partial<CircuitBreakerOptions>): void {
  options = { ...options, ...next };
}

export function resetCircuitBreaker(provider?: string): void {
  if (provider) state.delete(provider);
  else state.clear();
}

function get(provider: string): BreakerState {
  let entry = state.get(provider);
  if (!entry) {
    entry = {
      status: 'closed',
      consecutiveFailures: 0,
      firstFailureAt: null,
      openedAt: null,
    };
    state.set(provider, entry);
  }
  return entry;
}

/**
 * Returns true if the provider is currently allowed to be called.
 * Transitions an `open` breaker to `half_open` once cooldown elapses.
 */
export function shouldAttempt(provider: string, now = Date.now()): boolean {
  const entry = get(provider);
  if (entry.status === 'closed') return true;
  if (entry.status === 'half_open') return true;

  // status === 'open' — check if cooldown has elapsed
  if (entry.openedAt !== null && now - entry.openedAt >= options.cooldownMs) {
    entry.status = 'half_open';
    logger.info('Circuit breaker half-open', { provider });
    return true;
  }
  return false;
}

export function recordSuccess(provider: string): void {
  const entry = get(provider);
  if (entry.status !== 'closed' || entry.consecutiveFailures > 0) {
    logger.info('Circuit breaker closed', { provider, prevStatus: entry.status });
  }
  entry.status = 'closed';
  entry.consecutiveFailures = 0;
  entry.firstFailureAt = null;
  entry.openedAt = null;
}

export function recordProviderFailure(provider: string, now = Date.now()): void {
  const entry = get(provider);

  if (entry.status === 'half_open') {
    // Half-open probe failed: open immediately.
    entry.status = 'open';
    entry.openedAt = now;
    entry.consecutiveFailures += 1;
    logger.warn('Circuit breaker reopened', { provider, consecutiveFailures: entry.consecutiveFailures });
    return;
  }

  // Reset the rolling counter if the window has elapsed.
  if (
    entry.firstFailureAt !== null &&
    now - entry.firstFailureAt > options.failureWindowMs
  ) {
    entry.consecutiveFailures = 0;
    entry.firstFailureAt = null;
  }

  if (entry.firstFailureAt === null) entry.firstFailureAt = now;
  entry.consecutiveFailures += 1;

  if (entry.consecutiveFailures >= options.failureThreshold) {
    entry.status = 'open';
    entry.openedAt = now;
    logger.warn('Circuit breaker opened', {
      provider,
      consecutiveFailures: entry.consecutiveFailures,
      cooldownMs: options.cooldownMs,
    });
  }
}

export function snapshotState(): Record<string, BreakerState & { options: CircuitBreakerOptions }> {
  const out: Record<string, BreakerState & { options: CircuitBreakerOptions }> = {};
  for (const [provider, entry] of state.entries()) {
    out[provider] = { ...entry, options };
  }
  return out;
}
