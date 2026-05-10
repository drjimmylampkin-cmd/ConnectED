export const INTEGRATION_TYPES = [
  'oneroster',
  'lti13',
  'turnitin',
  'zoom',
  'teams',
  'meet',
  'sendgrid',
  'twilio',
] as const;

export type IntegrationType = typeof INTEGRATION_TYPES[number];

export type IntegrationCapability = 'sync' | 'import' | 'send' | 'action';
export type IntegrationStatus = 'disabled' | 'missing_config' | 'healthy' | 'degraded' | 'error';

export interface IntegrationRecord {
  id: string;
  schoolId: string;
  type: string;
  name: string;
  config: unknown;
  isActive: boolean;
  status?: string | null;
  lastSyncAt?: Date | null;
  lastHealthAt?: Date | null;
  lastError?: string | null;
}

export interface IntegrationHealth {
  status: IntegrationStatus;
  connected: boolean;
  message: string;
  checkedAt: string;
  latencyMs?: number;
  details?: Record<string, unknown>;
}

export interface IntegrationResult<T = unknown> {
  ok: boolean;
  provider: IntegrationType;
  operation: string;
  message: string;
  data?: T;
  error?: string;
  statusCode?: number;
  finishedAt: string;
}

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

export interface IntegrationContext {
  schoolId: string;
  integrationId?: string;
  actorId?: string | null;
}

export interface IntegrationAdapter<TConfig extends Record<string, unknown> = Record<string, unknown>> {
  type: IntegrationType;
  displayName: string;
  capabilities: IntegrationCapability[];
  configSchema: Array<{ key: keyof TConfig & string; label: string; secret?: boolean; required: boolean; placeholder?: string }>;
  validateConfig(config: Partial<TConfig>): ValidationResult;
  healthCheck(config: TConfig, context: IntegrationContext): Promise<IntegrationHealth>;
  sync?(config: TConfig, context: IntegrationContext, payload?: unknown): Promise<IntegrationResult>;
  import?(config: TConfig, context: IntegrationContext, payload?: unknown): Promise<IntegrationResult>;
  send?(config: TConfig, context: IntegrationContext, payload?: unknown): Promise<IntegrationResult>;
  action?(config: TConfig, context: IntegrationContext, payload?: unknown): Promise<IntegrationResult>;
  normalizeResult(result: unknown, operation: string): IntegrationResult;
}

export type AnyIntegrationAdapter = IntegrationAdapter<Record<string, unknown>>;

export class IntegrationConfigError extends Error {
  constructor(message: string, public readonly statusCode = 503) {
    super(message);
    this.name = 'IntegrationConfigError';
  }
}
