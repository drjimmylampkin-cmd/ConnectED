/**
 * State-transition coverage for the AI provider circuit-breaker:
 *  closed → open after `failureThreshold` consecutive failures
 *  open   → half_open after `cooldownMs` elapses
 *  half_open → closed on the next success
 *  half_open → open immediately on the next failure
 *
 * Each test resets the breaker so the module-level state cannot leak
 * between cases.
 */

import { describe, expect, it, beforeEach } from 'vitest';
import {
  configureCircuitBreaker,
  DEFAULT_CIRCUIT_BREAKER_OPTIONS,
  recordProviderFailure,
  recordSuccess,
  resetCircuitBreaker,
  shouldAttempt,
  snapshotState,
} from '@/lib/ai/circuit-breaker';

const PROVIDER = 'anthropic-test';

beforeEach(() => {
  resetCircuitBreaker();
  configureCircuitBreaker(DEFAULT_CIRCUIT_BREAKER_OPTIONS);
});

describe('AI provider circuit-breaker', () => {
  it('starts closed for any provider', () => {
    expect(shouldAttempt(PROVIDER)).toBe(true);
  });

  it('opens after failureThreshold consecutive failures', () => {
    configureCircuitBreaker({ failureThreshold: 3, failureWindowMs: 60_000, cooldownMs: 30_000 });
    for (let i = 0; i < 3; i++) recordProviderFailure(PROVIDER);
    expect(shouldAttempt(PROVIDER)).toBe(false);
    expect(snapshotState()[PROVIDER].status).toBe('open');
  });

  it('does not open before the threshold', () => {
    configureCircuitBreaker({ failureThreshold: 5, failureWindowMs: 60_000, cooldownMs: 30_000 });
    for (let i = 0; i < 4; i++) recordProviderFailure(PROVIDER);
    expect(shouldAttempt(PROVIDER)).toBe(true);
  });

  it('transitions open → half_open after cooldown elapses', () => {
    configureCircuitBreaker({ failureThreshold: 2, failureWindowMs: 60_000, cooldownMs: 1_000 });
    recordProviderFailure(PROVIDER);
    recordProviderFailure(PROVIDER);
    expect(snapshotState()[PROVIDER].status).toBe('open');

    // Simulate cooldown elapsing by passing a future `now`.
    const future = Date.now() + 2_000;
    expect(shouldAttempt(PROVIDER, future)).toBe(true);
    expect(snapshotState()[PROVIDER].status).toBe('half_open');
  });

  it('closes the breaker on a successful call after open or half_open', () => {
    configureCircuitBreaker({ failureThreshold: 2, failureWindowMs: 60_000, cooldownMs: 0 });
    recordProviderFailure(PROVIDER);
    recordProviderFailure(PROVIDER);
    // Cooldown 0 means the very next shouldAttempt flips to half_open.
    shouldAttempt(PROVIDER);
    recordSuccess(PROVIDER);
    expect(snapshotState()[PROVIDER].status).toBe('closed');
    expect(snapshotState()[PROVIDER].consecutiveFailures).toBe(0);
  });

  it('reopens immediately if the half_open probe fails', () => {
    configureCircuitBreaker({ failureThreshold: 2, failureWindowMs: 60_000, cooldownMs: 0 });
    recordProviderFailure(PROVIDER);
    recordProviderFailure(PROVIDER);
    shouldAttempt(PROVIDER); // → half_open
    recordProviderFailure(PROVIDER);
    expect(snapshotState()[PROVIDER].status).toBe('open');
  });

  it('isolates state per provider', () => {
    configureCircuitBreaker({ failureThreshold: 2, failureWindowMs: 60_000, cooldownMs: 30_000 });
    recordProviderFailure('provider-a');
    recordProviderFailure('provider-a');
    expect(shouldAttempt('provider-a')).toBe(false);
    expect(shouldAttempt('provider-b')).toBe(true);
  });

  it('resets the rolling counter after failureWindowMs of quiet', () => {
    configureCircuitBreaker({ failureThreshold: 3, failureWindowMs: 1_000, cooldownMs: 30_000 });
    const t0 = Date.now();
    recordProviderFailure(PROVIDER, t0);
    recordProviderFailure(PROVIDER, t0 + 100);
    // Window elapsed before the third failure → counter resets.
    recordProviderFailure(PROVIDER, t0 + 2_000);
    expect(snapshotState()[PROVIDER].status).toBe('closed');
    expect(snapshotState()[PROVIDER].consecutiveFailures).toBe(1);
  });
});
