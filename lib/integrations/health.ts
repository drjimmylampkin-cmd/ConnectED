import { db } from '@/lib/db';
import { getAdapter, requireConfiguredIntegration } from './registry';
import type { IntegrationContext, IntegrationHealth, IntegrationResult, IntegrationType, ValidationResult } from './types';

export function validateRequired(config: Record<string, unknown>, keys: string[]): ValidationResult {
  const errors = keys.filter(key => typeof config[key] !== 'string' || String(config[key]).trim().length === 0).map(key => `${key} is required`);
  return { ok: errors.length === 0, errors };
}

export function normalizeHttpResult(provider: IntegrationType, operation: string, response: Response, data?: unknown): IntegrationResult {
  return {
    ok: response.ok,
    provider,
    operation,
    message: response.ok ? `${operation} completed` : `${operation} failed with HTTP ${response.status}`,
    data,
    error: response.ok ? undefined : `HTTP ${response.status}`,
    statusCode: response.status,
    finishedAt: new Date().toISOString(),
  };
}

export function normalizeError(provider: IntegrationType, operation: string, err: unknown): IntegrationResult {
  return {
    ok: false,
    provider,
    operation,
    message: `${operation} failed`,
    error: err instanceof Error ? err.message : String(err),
    finishedAt: new Date().toISOString(),
  };
}

export async function timedHealthCheck(fn: () => Promise<Response>, healthyStatus = 200): Promise<IntegrationHealth> {
  const started = Date.now();
  try {
    const response = await fn();
    const latencyMs = Date.now() - started;
    const connected = response.status === healthyStatus || (healthyStatus === 200 && response.ok);
    return {
      status: connected ? 'healthy' : 'degraded',
      connected,
      message: connected ? 'Health check succeeded' : `Health check returned HTTP ${response.status}`,
      checkedAt: new Date().toISOString(),
      latencyMs,
      details: { httpStatus: response.status },
    };
  } catch (err) {
    return {
      status: 'error',
      connected: false,
      message: err instanceof Error ? err.message : String(err),
      checkedAt: new Date().toISOString(),
      latencyMs: Date.now() - started,
    };
  }
}

export async function checkIntegrationHealth(schoolId: string, type: IntegrationType, actorId?: string | null): Promise<IntegrationHealth> {
  try {
    const { integration, config } = await requireConfiguredIntegration(schoolId, type);
    if (!integration.isActive) {
      return { status: 'disabled', connected: false, message: 'Integration is disabled', checkedAt: new Date().toISOString() };
    }

    const adapter = getAdapter(type);
    const health = await adapter.healthCheck(config, { schoolId, integrationId: integration.id, actorId });
    await db.integration.update({
      where: { id: integration.id },
      data: { status: health.status, lastHealthAt: new Date(health.checkedAt), lastError: health.connected ? null : health.message },
    });
    await db.auditLog.create({
      data: { schoolId, actorId: actorId ?? undefined, resource: 'integration', action: 'health.checked', diff: { type, status: health.status, connected: health.connected } },
    });
    return health;
  } catch (err) {
    return {
      status: 'missing_config',
      connected: false,
      message: err instanceof Error ? err.message : String(err),
      checkedAt: new Date().toISOString(),
    };
  }
}

export async function readJsonSafely(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try { return JSON.parse(text); } catch { return { raw: text.slice(0, 500) }; }
}

export function contextHeaders(context: IntegrationContext): Record<string, string> {
  return { 'X-ConnectED-School': context.schoolId };
}
