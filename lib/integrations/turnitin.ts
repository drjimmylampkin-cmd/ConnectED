import type { IntegrationAdapter } from './types';
import { normalizeError, normalizeHttpResult, readJsonSafely, timedHealthCheck, validateRequired } from './health';

type TurnitinConfig = Record<string, unknown> & { baseUrl: string; apiKey: string };
const headers = (config: TurnitinConfig) => ({ Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' });

export const turnitinAdapter: IntegrationAdapter<TurnitinConfig> = {
  type: 'turnitin',
  displayName: 'Turnitin Similarity',
  capabilities: ['send', 'action'],
  configSchema: [
    { key: 'baseUrl', label: 'Turnitin API base URL', required: true, placeholder: 'https://api.turnitin.com' },
    { key: 'apiKey', label: 'API key', required: true, secret: true },
  ],
  validateConfig: config => validateRequired(config, ['baseUrl', 'apiKey']),
  healthCheck: config => timedHealthCheck(() => fetch(`${config.baseUrl.replace(/\/$/, '')}/api-status`, { headers: headers(config) })),
  async send(config, _context, payload) {
    try {
      const response = await fetch(`${config.baseUrl.replace(/\/$/, '')}/submissions`, { method: 'POST', headers: headers(config), body: JSON.stringify(payload ?? {}) });
      return normalizeHttpResult('turnitin', 'send', response, await readJsonSafely(response));
    } catch (err) { return normalizeError('turnitin', 'send', err); }
  },
  async action(config, context, payload) { return this.send!(config, context, payload); },
  normalizeResult: result => ({ ok: true, provider: 'turnitin', operation: 'normalize', message: 'Turnitin result normalized', data: result, finishedAt: new Date().toISOString() }),
};
