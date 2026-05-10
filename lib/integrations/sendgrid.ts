import type { IntegrationAdapter } from './types';
import { normalizeError, normalizeHttpResult, readJsonSafely, timedHealthCheck, validateRequired } from './health';

type SendgridConfig = Record<string, unknown> & { apiKey: string; fromEmail: string };
const headers = (config: SendgridConfig) => ({ Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' });
export const sendgridAdapter: IntegrationAdapter<SendgridConfig> = {
  type: 'sendgrid', displayName: 'SendGrid', capabilities: ['send'],
  configSchema: [ { key: 'apiKey', label: 'API key', required: true, secret: true }, { key: 'fromEmail', label: 'Default from email', required: true } ],
  validateConfig: config => validateRequired(config, ['apiKey', 'fromEmail']),
  healthCheck: config => timedHealthCheck(() => fetch('https://api.sendgrid.com/v3/scopes', { headers: headers(config) })),
  async send(config, _context, payload) {
    try {
      const body = payload ?? { from: { email: config.fromEmail }, personalizations: [], subject: 'ConnectED notification', content: [{ type: 'text/plain', value: 'ConnectED notification' }] };
      const response = await fetch('https://api.sendgrid.com/v3/mail/send', { method: 'POST', headers: headers(config), body: JSON.stringify(body) });
      return normalizeHttpResult('sendgrid', 'send', response, await readJsonSafely(response));
    } catch (err) { return normalizeError('sendgrid', 'send', err); }
  },
  normalizeResult: result => ({ ok: true, provider: 'sendgrid', operation: 'normalize', message: 'SendGrid result normalized', data: result, finishedAt: new Date().toISOString() }),
};
