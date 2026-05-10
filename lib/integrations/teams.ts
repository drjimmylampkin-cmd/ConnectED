import type { IntegrationAdapter } from './types';
import { normalizeError, normalizeHttpResult, readJsonSafely, timedHealthCheck, validateRequired } from './health';

type TeamsConfig = Record<string, unknown> & { tenantId: string; clientId: string; clientSecret: string; organizerUserId: string };
async function token(config: TeamsConfig) {
  const response = await fetch(`https://login.microsoftonline.com/${config.tenantId}/oauth2/v2.0/token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: config.clientId, client_secret: config.clientSecret, grant_type: 'client_credentials', scope: 'https://graph.microsoft.com/.default' }),
  });
  const data = await response.json() as { access_token?: string };
  return data.access_token ?? '';
}
export const teamsAdapter: IntegrationAdapter<TeamsConfig> = {
  type: 'teams', displayName: 'Microsoft Teams', capabilities: ['action'],
  configSchema: [
    { key: 'tenantId', label: 'Azure tenant ID', required: true }, { key: 'clientId', label: 'Client ID', required: true }, { key: 'clientSecret', label: 'Client secret', required: true, secret: true }, { key: 'organizerUserId', label: 'Organizer user ID', required: true },
  ],
  validateConfig: config => validateRequired(config, ['tenantId', 'clientId', 'clientSecret', 'organizerUserId']),
  healthCheck: config => timedHealthCheck(async () => fetch('https://graph.microsoft.com/v1.0/organization', { headers: { Authorization: `Bearer ${await token(config)}` } })),
  async action(config, _context, payload) {
    try {
      const response = await fetch(`https://graph.microsoft.com/v1.0/users/${config.organizerUserId}/onlineMeetings`, { method: 'POST', headers: { Authorization: `Bearer ${await token(config)}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload ?? { subject: 'ConnectED class session' }) });
      return normalizeHttpResult('teams', 'action', response, await readJsonSafely(response));
    } catch (err) { return normalizeError('teams', 'action', err); }
  },
  normalizeResult: result => ({ ok: true, provider: 'teams', operation: 'normalize', message: 'Teams result normalized', data: result, finishedAt: new Date().toISOString() }),
};
