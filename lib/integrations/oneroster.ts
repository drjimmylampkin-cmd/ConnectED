import type { IntegrationAdapter, IntegrationContext } from './types';
import { contextHeaders, normalizeError, normalizeHttpResult, readJsonSafely, timedHealthCheck, validateRequired } from './health';
import { reconcileOneRosterSnapshot, type OneRosterSnapshot } from './oneroster-sync';

type OneRosterConfig = Record<string, unknown> & { baseUrl: string; clientId: string; clientSecret: string; tokenUrl?: string };

async function bearer(config: OneRosterConfig): Promise<string> {
  if (!config.tokenUrl) return String(config.clientSecret);
  const response = await fetch(config.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: config.clientId, client_secret: config.clientSecret }),
  });
  const data = await response.json() as { access_token?: string };
  return data.access_token ?? '';
}

async function fetchEndpoint(config: OneRosterConfig, context: IntegrationContext, endpoint: string): Promise<unknown[]> {
  const base = config.baseUrl.replace(/\/$/, '');
  const response = await fetch(`${base}/${endpoint}`, {
    headers: { Authorization: `Bearer ${await bearer(config)}`, ...contextHeaders(context) },
  });
  if (!response.ok) return [];
  const json = await readJsonSafely(response);
  if (json && typeof json === 'object' && endpoint in (json as Record<string, unknown>)) {
    return (json as Record<string, unknown[]>)[endpoint] ?? [];
  }
  return Array.isArray(json) ? json : [];
}

export const oneRosterAdapter: IntegrationAdapter<OneRosterConfig> = {
  type: 'oneroster',
  displayName: 'OneRoster SIS',
  capabilities: ['sync', 'import'],
  configSchema: [
    { key: 'baseUrl', label: 'OneRoster base URL', required: true, placeholder: 'https://sis.example.edu/ims/oneroster/v1p1' },
    { key: 'tokenUrl', label: 'OAuth token URL', required: false },
    { key: 'clientId', label: 'Client ID', required: true },
    { key: 'clientSecret', label: 'Client secret or bearer token', required: true, secret: true },
  ],
  validateConfig: config => validateRequired(config, ['baseUrl', 'clientId', 'clientSecret']),
  async healthCheck(config, context) {
    return timedHealthCheck(async () => fetch(`${config.baseUrl.replace(/\/$/, '')}/academicSessions`, { headers: { Authorization: `Bearer ${await bearer(config)}`, ...contextHeaders(context) } }));
  },
  async sync(config, context) {
    try {
      const [users, classes, enrollments] = await Promise.all([
        fetchEndpoint(config, context, 'users'),
        fetchEndpoint(config, context, 'classes'),
        fetchEndpoint(config, context, 'enrollments'),
      ]);

      const snapshot: OneRosterSnapshot = {
        users: users as OneRosterSnapshot['users'],
        classes: classes as OneRosterSnapshot['classes'],
        enrollments: enrollments as OneRosterSnapshot['enrollments'],
      };

      return reconcileOneRosterSnapshot(context, snapshot);
    } catch (err) { return normalizeError('oneroster', 'sync', err); }
  },
  async import(config, context, payload) { return this.sync!(config, context, payload); },
  normalizeResult: result => ({ ok: true, provider: 'oneroster', operation: 'normalize', message: 'OneRoster result normalized', data: result, finishedAt: new Date().toISOString() }),
};
