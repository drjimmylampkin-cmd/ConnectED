import type { IntegrationAdapter } from './types';
import { normalizeError, normalizeHttpResult, readJsonSafely, timedHealthCheck, validateRequired } from './health';

type MeetConfig = Record<string, unknown> & { accessToken: string; calendarId: string };
const headers = (config: MeetConfig) => ({ Authorization: `Bearer ${config.accessToken}`, 'Content-Type': 'application/json' });
export const meetAdapter: IntegrationAdapter<MeetConfig> = {
  type: 'meet', displayName: 'Google Meet', capabilities: ['action'],
  configSchema: [
    { key: 'accessToken', label: 'Google OAuth access token', required: true, secret: true }, { key: 'calendarId', label: 'Calendar ID', required: true, placeholder: 'primary' },
  ],
  validateConfig: config => validateRequired(config, ['accessToken', 'calendarId']),
  healthCheck: config => timedHealthCheck(() => fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(config.calendarId)}`, { headers: headers(config) })),
  async action(config, _context, payload) {
    try {
      const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(config.calendarId)}/events?conferenceDataVersion=1`, { method: 'POST', headers: headers(config), body: JSON.stringify(payload ?? { summary: 'ConnectED class session', conferenceData: { createRequest: { requestId: crypto.randomUUID() } } }) });
      return normalizeHttpResult('meet', 'action', response, await readJsonSafely(response));
    } catch (err) { return normalizeError('meet', 'action', err); }
  },
  normalizeResult: result => ({ ok: true, provider: 'meet', operation: 'normalize', message: 'Google Meet result normalized', data: result, finishedAt: new Date().toISOString() }),
};
