import type { IntegrationAdapter } from './types';
import { normalizeError, normalizeHttpResult, readJsonSafely, timedHealthCheck, validateRequired } from './health';

type LtiConfig = Record<string, unknown> & { issuer: string; clientId: string; jwksUrl: string; oidcAuthUrl: string; tokenUrl: string; deploymentId: string };

export const lti13Adapter: IntegrationAdapter<LtiConfig> = {
  type: 'lti13',
  displayName: 'LTI 1.3 Tool Platform',
  capabilities: ['action'],
  configSchema: [
    { key: 'issuer', label: 'Issuer', required: true },
    { key: 'clientId', label: 'Client ID', required: true },
    { key: 'deploymentId', label: 'Deployment ID', required: true },
    { key: 'oidcAuthUrl', label: 'OIDC auth URL', required: true },
    { key: 'tokenUrl', label: 'OAuth token URL', required: true },
    { key: 'jwksUrl', label: 'JWKS URL', required: true },
  ],
  validateConfig: config => validateRequired(config, ['issuer', 'clientId', 'deploymentId', 'oidcAuthUrl', 'tokenUrl', 'jwksUrl']),
  healthCheck: config => timedHealthCheck(() => fetch(config.jwksUrl)),
  async action(config, _context, payload) {
    try {
      const response = await fetch(config.jwksUrl);
      return normalizeHttpResult('lti13', 'action', response, { jwks: await readJsonSafely(response), payload });
    } catch (err) { return normalizeError('lti13', 'action', err); }
  },
  normalizeResult: result => ({ ok: true, provider: 'lti13', operation: 'normalize', message: 'LTI result normalized', data: result, finishedAt: new Date().toISOString() }),
};
