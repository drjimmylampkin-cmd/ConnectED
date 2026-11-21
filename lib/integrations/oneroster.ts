import type { IntegrationAdapter, IntegrationContext, IntegrationResult } from './types';
import { contextHeaders, normalizeError, normalizeHttpResult, readJsonSafely, timedHealthCheck, validateRequired } from './health';
import { reconcileOneRosterSnapshot, type OneRosterSnapshot } from './oneroster-sync';

type OneRosterConfig = Record<string, unknown> & {
  baseUrl: string;
  clientId: string;
  clientSecret: string;
  tokenUrl?: string;
};

type OneRosterCollection = 'academicSessions' | 'classes' | 'users' | 'enrollments';

interface OneRosterUser {
  sourcedId?: string;
  username?: string;
  givenName?: string;
  familyName?: string;
  email?: string;
  role?: string;
  enabledUser?: boolean;
  agents?: Array<{ sourcedId?: string }>;
}

interface OneRosterClass {
  sourcedId?: string;
  title?: string;
  classCode?: string;
  course?: { sourcedId?: string };
  term?: { sourcedId?: string };
  school?: { sourcedId?: string };
}

interface OneRosterEnrollment {
  sourcedId?: string;
  user?: { sourcedId?: string };
  class?: { sourcedId?: string };
  role?: string;
  beginDate?: string;
  endDate?: string;
}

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

async function fetchEndpoint(config: OneRosterConfig, context: IntegrationContext, endpoint: string): Promise<{ data: unknown[]; error?: string }> {
  const base = config.baseUrl.replace(/\/$/, '');
  const response = await fetch(`${base}/${endpoint}`, {
    headers: { Authorization: `Bearer ${await bearer(config)}`, ...contextHeaders(context) },
  });
  if (!response.ok) {
    console.warn(`[oneroster] ${endpoint} returned HTTP ${response.status} for school ${context.schoolId}`);
    return { data: [], error: `${endpoint} returned HTTP ${response.status}` };
  }
  const json = await readJsonSafely(response);
  if (json && typeof json === 'object' && endpoint in (json as Record<string, unknown>)) {
    return { data: (json as Record<string, unknown[]>)[endpoint] ?? [] };
  }
  return { data: Array.isArray(json) ? json : [] };
}

function base(config: OneRosterConfig): string {
  return config.baseUrl.replace(/\/$/, '');
}

function collectionFromPayload(payload: unknown): OneRosterCollection[] {
  if (!payload || typeof payload !== 'object') return ['academicSessions', 'classes', 'users', 'enrollments'];
  const requested = (payload as { collections?: unknown }).collections;
  if (!Array.isArray(requested)) return ['academicSessions', 'classes', 'users', 'enrollments'];
  const allowed = new Set<OneRosterCollection>(['academicSessions', 'classes', 'users', 'enrollments']);
  const filtered = requested.filter((item): item is OneRosterCollection => typeof item === 'string' && allowed.has(item as OneRosterCollection));
  return filtered.length ? filtered : ['academicSessions', 'classes', 'users', 'enrollments'];
}

async function fetchCollection(config: OneRosterConfig, context: IntegrationContext, collection: OneRosterCollection): Promise<unknown[]> {
  const token = await bearer(config);
  const response = await fetch(`${base(config)}/${collection}?limit=500`, {
    headers: { Authorization: `Bearer ${token}`, ...contextHeaders(context) },
  });
  const json = await readJsonSafely(response);
  if (!response.ok) throw new Error(`OneRoster ${collection} failed with HTTP ${response.status}`);
  if (!json || typeof json !== 'object') return [];
  const maybe = (json as Record<string, unknown>)[collection];
  return Array.isArray(maybe) ? maybe : [];
}

function normalizeUser(user: OneRosterUser) {
  return {
    sourceId: user.sourcedId ?? null,
    username: user.username ?? null,
    email: user.email ?? null,
    firstName: user.givenName ?? null,
    lastName: user.familyName ?? null,
    role: user.role ?? null,
    enabled: user.enabledUser !== false,
    guardianSourceIds: user.agents?.map((agent) => agent.sourcedId).filter(Boolean) ?? [],
  };
}

function normalizeClass(item: OneRosterClass) {
  return {
    sourceId: item.sourcedId ?? null,
    title: item.title ?? null,
    code: item.classCode ?? null,
    courseSourceId: item.course?.sourcedId ?? null,
    termSourceId: item.term?.sourcedId ?? null,
    schoolSourceId: item.school?.sourcedId ?? null,
  };
}

function normalizeEnrollment(item: OneRosterEnrollment) {
  return {
    sourceId: item.sourcedId ?? null,
    userSourceId: item.user?.sourcedId ?? null,
    classSourceId: item.class?.sourcedId ?? null,
    role: item.role ?? null,
    beginDate: item.beginDate ?? null,
    endDate: item.endDate ?? null,
  };
}

function normalizeRoster(raw: Partial<Record<OneRosterCollection, unknown[]>>) {
  const users = (raw.users ?? []).map((item) => normalizeUser(item as OneRosterUser));
  const classes = (raw.classes ?? []).map((item) => normalizeClass(item as OneRosterClass));
  const enrollments = (raw.enrollments ?? []).map((item) => normalizeEnrollment(item as OneRosterEnrollment));
  return {
    academicSessions: raw.academicSessions ?? [],
    users,
    classes,
    enrollments,
    counts: {
      academicSessions: raw.academicSessions?.length ?? 0,
      users: users.length,
      classes: classes.length,
      enrollments: enrollments.length,
    },
  };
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
    return timedHealthCheck(async () => fetch(`${base(config)}/academicSessions`, { headers: { Authorization: `Bearer ${await bearer(config)}`, ...contextHeaders(context) } }));
  },
  async sync(config, context, payload) {
    try {
      const [usersResult, classesResult, enrollmentsResult] = await Promise.all([
        fetchEndpoint(config, context, 'users'),
        fetchEndpoint(config, context, 'classes'),
        fetchEndpoint(config, context, 'enrollments'),
      ]);

      const fetchErrors = [usersResult, classesResult, enrollmentsResult]
        .filter((r) => r.error)
        .map((r) => r.error!);

      if (fetchErrors.length === 3) {
        return normalizeError('oneroster', 'sync', new Error(`All endpoints failed: ${fetchErrors.join('; ')}`));
      }

      const snapshot: OneRosterSnapshot = {
        users: usersResult.data as OneRosterSnapshot['users'],
        classes: classesResult.data as OneRosterSnapshot['classes'],
        enrollments: enrollmentsResult.data as OneRosterSnapshot['enrollments'],
      };

      const result = await reconcileOneRosterSnapshot(context, snapshot);
      if (fetchErrors.length > 0) {
        (result.data as Record<string, unknown>).fetchWarnings = fetchErrors;
      }
      return result;
      const collections = collectionFromPayload(payload);
      const raw: Partial<Record<OneRosterCollection, unknown[]>> = {};
      for (const collection of collections) {
        raw[collection] = await fetchCollection(config, context, collection);
      }
      const normalized = normalizeRoster(raw);
      return {
        ok: true,
        provider: 'oneroster',
        operation: 'sync',
        message: `OneRoster sync preview normalized ${Object.values(normalized.counts).reduce((a, b) => a + b, 0)} records`,
        data: normalized,
        finishedAt: new Date().toISOString(),
      } satisfies IntegrationResult;
    } catch (err) { return normalizeError('oneroster', 'sync', err); }
  },
  async import(config, context, payload) { return this.sync!(config, context, payload); },
  normalizeResult: result => ({ ok: true, provider: 'oneroster', operation: 'normalize', message: 'OneRoster result normalized', data: result, finishedAt: new Date().toISOString() }),
};

export const __test__ = { normalizeRoster, collectionFromPayload };
