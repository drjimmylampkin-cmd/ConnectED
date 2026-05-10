import type { IntegrationAdapter } from './types';
import { normalizeError, normalizeHttpResult, readJsonSafely, timedHealthCheck, validateRequired } from './health';

type TwilioConfig = Record<string, unknown> & { accountSid: string; authToken: string; fromNumber: string };
const auth = (config: TwilioConfig) => `Basic ${Buffer.from(`${config.accountSid}:${config.authToken}`).toString('base64')}`;
export const twilioAdapter: IntegrationAdapter<TwilioConfig> = {
  type: 'twilio', displayName: 'Twilio', capabilities: ['send'],
  configSchema: [ { key: 'accountSid', label: 'Account SID', required: true }, { key: 'authToken', label: 'Auth token', required: true, secret: true }, { key: 'fromNumber', label: 'From number', required: true } ],
  validateConfig: config => validateRequired(config, ['accountSid', 'authToken', 'fromNumber']),
  healthCheck: config => timedHealthCheck(() => fetch(`https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}.json`, { headers: { Authorization: auth(config) } })),
  async send(config, _context, payload) {
    try {
      const p = (payload ?? {}) as { to?: string; body?: string };
      const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}/Messages.json`, { method: 'POST', headers: { Authorization: auth(config), 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ From: config.fromNumber, To: p.to ?? '', Body: p.body ?? 'ConnectED notification' }) });
      return normalizeHttpResult('twilio', 'send', response, await readJsonSafely(response));
    } catch (err) { return normalizeError('twilio', 'send', err); }
  },
  normalizeResult: result => ({ ok: true, provider: 'twilio', operation: 'normalize', message: 'Twilio result normalized', data: result, finishedAt: new Date().toISOString() }),
};
