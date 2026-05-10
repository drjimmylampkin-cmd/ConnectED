import { db } from '@/lib/db';
import { decryptJson, encryptJson } from '@/lib/crypto/encrypt';
import { enqueueIntegrationJob } from '@/lib/jobs/queues';
import type { AnyIntegrationAdapter, IntegrationResult, IntegrationType } from './types';
import { INTEGRATION_TYPES, IntegrationConfigError } from './types';
import { oneRosterAdapter } from './oneroster';
import { lti13Adapter } from './lti13';
import { turnitinAdapter } from './turnitin';
import { zoomAdapter } from './zoom';
import { teamsAdapter } from './teams';
import { meetAdapter } from './meet';
import { sendgridAdapter } from './sendgrid';
import { twilioAdapter } from './twilio';

const adapters: Record<IntegrationType, AnyIntegrationAdapter> = {
  oneroster: oneRosterAdapter,
  lti13: lti13Adapter,
  turnitin: turnitinAdapter,
  zoom: zoomAdapter,
  teams: teamsAdapter,
  meet: meetAdapter,
  sendgrid: sendgridAdapter,
  twilio: twilioAdapter,
};

export function isIntegrationType(value: string): value is IntegrationType {
  return (INTEGRATION_TYPES as readonly string[]).includes(value);
}

export function getAdapter(type: IntegrationType): AnyIntegrationAdapter {
  return adapters[type];
}

export function listAdapters(): AnyIntegrationAdapter[] {
  return INTEGRATION_TYPES.map(type => adapters[type]);
}

export async function decryptIntegrationConfig(config: unknown): Promise<Record<string, unknown>> {
  if (typeof config !== 'string') return {};
  return decryptJson<Record<string, unknown>>(config);
}

export async function saveIntegrationConfig(input: {
  schoolId: string;
  type: IntegrationType;
  name?: string;
  config: Record<string, unknown>;
  actorId?: string | null;
}) {
  const adapter = getAdapter(input.type);
  const validation = adapter.validateConfig(input.config);
  if (!validation.ok) {
    throw new IntegrationConfigError(`Invalid ${adapter.displayName} configuration: ${validation.errors.join(', ')}`, 400);
  }

  const encrypted = await encryptJson(input.config);
  const integration = await db.integration.upsert({
    where: { schoolId_type: { schoolId: input.schoolId, type: input.type } },
    update: {
      name: input.name ?? adapter.displayName,
      config: encrypted,
      status: 'disabled',
      lastError: null,
    },
    create: {
      schoolId: input.schoolId,
      type: input.type,
      name: input.name ?? adapter.displayName,
      config: encrypted,
      isActive: false,
      status: 'disabled',
    },
  });

  await db.auditLog.create({
    data: {
      schoolId: input.schoolId,
      actorId: input.actorId ?? undefined,
      resource: 'integration',
      action: 'config.updated',
      diff: { type: input.type, configuredKeys: Object.keys(input.config) },
    },
  });

  return integration;
}

export async function requireConfiguredIntegration(schoolId: string, type: IntegrationType) {
  const integration = await db.integration.findUnique({ where: { schoolId_type: { schoolId, type } } });
  if (!integration) throw new IntegrationConfigError(`${getAdapter(type).displayName} is not configured`, 503);
  const config = await decryptIntegrationConfig(integration.config);
  const validation = getAdapter(type).validateConfig(config);
  if (!validation.ok) throw new IntegrationConfigError(`${getAdapter(type).displayName} configuration is incomplete`, 503);
  return { integration, config };
}

export async function setIntegrationEnabled(input: { schoolId: string; type: IntegrationType; enabled: boolean; actorId?: string | null }) {
  const { integration, config } = await requireConfiguredIntegration(input.schoolId, input.type);
  const adapter = getAdapter(input.type);

  if (input.enabled) {
    const health = await adapter.healthCheck(config, { schoolId: input.schoolId, integrationId: integration.id, actorId: input.actorId });
    await db.integration.update({
      where: { id: integration.id },
      data: {
        isActive: health.connected,
        status: health.status,
        lastHealthAt: new Date(health.checkedAt),
        lastError: health.connected ? null : health.message,
      },
    });
    if (!health.connected) throw new IntegrationConfigError(`Cannot enable ${adapter.displayName}: ${health.message}`, 503);
  } else {
    await db.integration.update({ where: { id: integration.id }, data: { isActive: false, status: 'disabled' } });
  }

  await db.auditLog.create({
    data: {
      schoolId: input.schoolId,
      actorId: input.actorId ?? undefined,
      resource: 'integration',
      action: input.enabled ? 'enabled' : 'disabled',
      diff: { type: input.type },
    },
  });
}

export async function runIntegrationOperation(input: {
  schoolId: string;
  type: IntegrationType;
  operation: 'sync' | 'import' | 'send' | 'action';
  payload?: unknown;
  actorId?: string | null;
}): Promise<IntegrationResult> {
  const { integration, config } = await requireConfiguredIntegration(input.schoolId, input.type);
  if (!integration.isActive) throw new IntegrationConfigError(`${getAdapter(input.type).displayName} is disabled`, 503);

  const adapter = getAdapter(input.type);
  const health = await adapter.healthCheck(config, { schoolId: input.schoolId, integrationId: integration.id, actorId: input.actorId });
  if (!health.connected) {
    await db.integration.update({ where: { id: integration.id }, data: { status: health.status, lastHealthAt: new Date(health.checkedAt), lastError: health.message } });
    throw new IntegrationConfigError(`${adapter.displayName} is not connected: ${health.message}`, 503);
  }

  const method = adapter[input.operation];
  if (!method) throw new IntegrationConfigError(`${adapter.displayName} does not support ${input.operation}`, 400);

  const run = await db.integrationSyncRun.create({
    data: { schoolId: input.schoolId, integrationId: integration.id, type: input.type, operation: input.operation, status: 'running', startedAt: new Date() },
  });

  try {
    const result = await method.call(adapter, config, { schoolId: input.schoolId, integrationId: integration.id, actorId: input.actorId }, input.payload);
    await db.integrationSyncRun.update({
      where: { id: run.id },
      data: { status: result.ok ? 'succeeded' : 'failed', finishedAt: new Date(result.finishedAt), result: result.data ?? {}, error: result.error },
    });
    await db.integration.update({ where: { id: integration.id }, data: { lastSyncAt: new Date(), status: 'healthy', lastError: result.error ?? null } });
    await db.auditLog.create({ data: { schoolId: input.schoolId, actorId: input.actorId ?? undefined, resource: 'integration', action: `${input.operation}.completed`, diff: { type: input.type, ok: result.ok } } });
    return result;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await db.integrationSyncRun.update({ where: { id: run.id }, data: { status: 'failed', finishedAt: new Date(), error: message } });
    await db.integration.update({ where: { id: integration.id }, data: { status: 'error', lastError: message } });
    throw err;
  }
}

export async function enqueueLongRunningIntegrationOperation(input: {
  schoolId: string;
  type: IntegrationType;
  operation: 'sync' | 'import' | 'send' | 'action';
  payload?: unknown;
  actorId?: string | null;
}) {
  const { integration } = await requireConfiguredIntegration(input.schoolId, input.type);
  return enqueueIntegrationJob(input.operation, { ...input, integrationId: integration.id });
}

interface IntegrationSyncRunSummary { id: string; operation: string; status: string; startedAt: Date; finishedAt: Date | null; error: string | null }
interface IntegrationSummaryRecord { name: string; type: string; isActive: boolean; status: string | null; lastHealthAt: Date | null; lastSyncAt: Date | null; lastError: string | null; syncRuns: IntegrationSyncRunSummary[] }

export async function listIntegrationSummaries(schoolId: string) {
  const records = await db.integration.findMany({
    where: { schoolId },
    include: { syncRuns: { orderBy: { startedAt: 'desc' }, take: 5 } },
    orderBy: { type: 'asc' },
  }) as IntegrationSummaryRecord[];
  const byType = new Map<string, IntegrationSummaryRecord>(records.map((record: IntegrationSummaryRecord) => [record.type, record]));

  return listAdapters().map(adapter => {
    const record = byType.get(adapter.type);
    return {
      type: adapter.type,
      name: record?.name ?? adapter.displayName,
      displayName: adapter.displayName,
      capabilities: adapter.capabilities,
      configSchema: adapter.configSchema,
      configured: Boolean(record),
      enabled: Boolean(record?.isActive),
      status: record?.status ?? 'missing_config',
      connected: record?.status === 'healthy' && Boolean(record?.isActive),
      lastHealthAt: record?.lastHealthAt?.toISOString() ?? null,
      lastSyncAt: record?.lastSyncAt?.toISOString() ?? null,
      lastError: record?.lastError ?? null,
      recentRuns: record?.syncRuns.map((run: IntegrationSyncRunSummary) => ({
        id: run.id,
        operation: run.operation,
        status: run.status,
        startedAt: run.startedAt.toISOString(),
        finishedAt: run.finishedAt?.toISOString() ?? null,
        error: run.error,
      })) ?? [],
    };
  });
}
