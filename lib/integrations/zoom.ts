import type { IntegrationAdapter } from './types';
import { normalizeError, normalizeHttpResult, readJsonSafely, timedHealthCheck, validateRequired } from './health';

type ZoomConfig = Record<string, unknown> & { accountId: string; clientId: string; clientSecret: string };
async function token(config: ZoomConfig) {
  const basic = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64');
  const response = await fetch(`https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(config.accountId)}`, { method: 'POST', headers: { Authorization: `Basic ${basic}` } });
  const data = await response.json() as { access_token?: string };
  return data.access_token ?? '';
}
export const zoomAdapter: IntegrationAdapter<ZoomConfig> = {
  type: 'zoom', displayName: 'Zoom', capabilities: ['action'],
  configSchema: [
    { key: 'accountId', label: 'Account ID', required: true }, { key: 'clientId', label: 'Client ID', required: true }, { key: 'clientSecret', label: 'Client secret', required: true, secret: true },
  ],
  validateConfig: config => validateRequired(config, ['accountId', 'clientId', 'clientSecret']),
  healthCheck: config => timedHealthCheck(async () => fetch('https://api.zoom.us/v2/users/me', { headers: { Authorization: `Bearer ${await token(config)}` } })),
  async action(config, _context, payload) {
    try {
      const response = await fetch('https://api.zoom.us/v2/users/me/meetings', { method: 'POST', headers: { Authorization: `Bearer ${await token(config)}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload ?? { topic: 'ConnectED class session', type: 2 }) });
      return normalizeHttpResult('zoom', 'action', response, await readJsonSafely(response));
    } catch (err) { return normalizeError('zoom', 'action', err); }
  },
  normalizeResult: result => ({ ok: true, provider: 'zoom', operation: 'normalize', message: 'Zoom result normalized', data: result, finishedAt: new Date().toISOString() }),
};
