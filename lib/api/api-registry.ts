/**
 * Canonical API registry — names every production HTTP route ConnectED
 * exposes and records whether it is fully real (Prisma + guardRoute),
 * partial, mock-only, missing, or deprecated. Provides a machine-readable
 * inventory so admins/operators can audit consistency between
 * documentation, frontend usage, and route implementation.
 */

export type ApiStatus = 'real' | 'partial' | 'mock_only' | 'missing' | 'deprecated';

export type ApiCategory =
  | 'auth'
  | 'domain'
  | 'dashboard'
  | 'course'
  | 'assignment'
  | 'submission'
  | 'grade'
  | 'attendance'
  | 'message'
  | 'discussion'
  | 'notification'
  | 'ai'
  | 'intelligence'
  | 'agent'
  | 'integrity'
  | 'upload'
  | 'webhook'
  | 'integration'
  | 'system';

export interface ApiContract {
  key: string;
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  path: string;
  status: ApiStatus;
  category: ApiCategory;
  usesPrisma: boolean;
  tenantScoped: boolean;
  usesGuardRoute: boolean;
  notes?: string[];
}

export const API_REGISTRY: ApiContract[] = [
  {
    key: 'domain.list',
    method: 'GET',
    path: '/api/domain/:resource',
    status: 'real',
    category: 'domain',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: false,
    notes: ['Uses requireSession and lib/domain/service.ts tenant filters.'],
  },
  {
    key: 'domain.create',
    method: 'POST',
    path: '/api/domain/:resource',
    status: 'real',
    category: 'domain',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: false,
    notes: ['Writes audit logs through domain service.'],
  },
  {
    key: 'ai.tutor',
    method: 'POST',
    path: '/api/ai/tutor',
    status: 'real',
    category: 'ai',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: true,
    notes: ['Clean route delegates to runTutorEngine.'],
  },
  {
    key: 'ai.risk',
    method: 'POST',
    path: '/api/ai/risk',
    status: 'real',
    category: 'ai',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: false,
    notes: [
      'Deterministic risk scoring with persisted RiskScore rows; AI is used only for narrative recommendations.',
    ],
  },
  {
    key: 'ai.parent_communication',
    method: 'POST',
    path: '/api/ai/parent-communication',
    status: 'real',
    category: 'ai',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: true,
    notes: ['Drafts parent-safe messages grounded in approved facts with provider provenance.'],
  },
  {
    key: 'intelligence.business',
    method: 'GET',
    path: '/api/intelligence/business',
    status: 'real',
    category: 'intelligence',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: true,
    notes: ['IntelligenceSnapshot persistence available via ?persist=true.'],
  },
  {
    key: 'intelligence.academic',
    method: 'GET',
    path: '/api/intelligence/academic',
    status: 'real',
    category: 'intelligence',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: true,
  },
  {
    key: 'intelligence.risk',
    method: 'POST',
    path: '/api/intelligence/risk',
    status: 'real',
    category: 'intelligence',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: true,
  },
  {
    key: 'intelligence.interventions.recommend',
    method: 'POST',
    path: '/api/intelligence/interventions/recommend',
    status: 'real',
    category: 'intelligence',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: true,
  },
  {
    key: 'intelligence.interventions.create',
    method: 'POST',
    path: '/api/intelligence/interventions/create',
    status: 'real',
    category: 'intelligence',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: true,
  },
  {
    key: 'intelligence.standards_mastery',
    method: 'GET',
    path: '/api/intelligence/standards-mastery',
    status: 'real',
    category: 'intelligence',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: true,
  },
  {
    key: 'agents.run',
    method: 'POST',
    path: '/api/ai/agents/run',
    status: 'real',
    category: 'agent',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: true,
  },
  {
    key: 'course.detail',
    method: 'GET',
    path: '/api/courses/:id',
    status: 'real',
    category: 'course',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: true,
  },
  {
    key: 'course.update',
    method: 'PATCH',
    path: '/api/courses/:id',
    status: 'real',
    category: 'course',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: true,
  },
  {
    key: 'course.delete',
    method: 'DELETE',
    path: '/api/courses/:id',
    status: 'real',
    category: 'course',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: true,
  },
  {
    key: 'submission.draft',
    method: 'POST',
    path: '/api/assignments/:id/submissions/draft',
    status: 'real',
    category: 'submission',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: true,
    notes: ['Attempt number computed from DB.'],
  },
  {
    key: 'submission.submit',
    method: 'POST',
    path: '/api/assignments/:id/submissions/submit',
    status: 'real',
    category: 'submission',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: true,
    notes: ['Supports promoting a DRAFT to SUBMITTED/LATE or creating a new submission.'],
  },
  {
    key: 'uploads.create',
    method: 'POST',
    path: '/api/uploads',
    status: 'real',
    category: 'upload',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: true,
    notes: ['Backed by configured storage adapter; magic-byte sniff for mime safety.'],
  },
  {
    key: 'uploads.read',
    method: 'GET',
    path: '/api/uploads/:id',
    status: 'real',
    category: 'upload',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: false,
  },
  {
    key: 'webhooks.dispatch',
    method: 'POST',
    path: '/api/webhooks/dispatch',
    status: 'real',
    category: 'webhook',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: false,
    notes: ['DB-backed Webhook lookup; queued via BullMQ when REDIS_URL is set.'],
  },
  {
    key: 'notifications.list',
    method: 'GET',
    path: '/api/notifications',
    status: 'real',
    category: 'notification',
    usesPrisma: true,
    tenantScoped: false,
    usesGuardRoute: false,
    notes: ['Scoped per user, not per tenant; tenant scope enforced by session.'],
  },
  {
    key: 'notifications.markRead',
    method: 'PATCH',
    path: '/api/notifications',
    status: 'real',
    category: 'notification',
    usesPrisma: true,
    tenantScoped: false,
    usesGuardRoute: false,
  },
  {
    key: 'system.capabilities',
    method: 'GET',
    path: '/api/system/capabilities',
    status: 'real',
    category: 'system',
    usesPrisma: false,
    tenantScoped: true,
    usesGuardRoute: true,
  },
  {
    key: 'system.competitive_advantages',
    method: 'GET',
    path: '/api/system/competitive-advantages',
    status: 'real',
    category: 'system',
    usesPrisma: false,
    tenantScoped: true,
    usesGuardRoute: true,
  },
  {
    key: 'system.api_registry',
    method: 'GET',
    path: '/api/system/api-registry',
    status: 'real',
    category: 'system',
    usesPrisma: false,
    tenantScoped: true,
    usesGuardRoute: true,
  },
  {
    key: 'system.production_readiness',
    method: 'GET',
    path: '/api/system/production-readiness',
    status: 'real',
    category: 'system',
    usesPrisma: false,
    tenantScoped: true,
    usesGuardRoute: true,
    notes: ['Exposes summary, byCategory, and per-check rollup of the readiness registry.'],
  },
  {
    key: 'system.health_deep',
    method: 'GET',
    path: '/api/system/health/deep',
    status: 'real',
    category: 'system',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: true,
    notes: ['Round-trips Postgres + Redis; returns 503 on dependency failure.'],
  },
  {
    key: 'system.jobs.production_readiness',
    method: 'POST',
    path: '/api/system/jobs/production-readiness',
    status: 'real',
    category: 'system',
    usesPrisma: false,
    tenantScoped: true,
    usesGuardRoute: true,
    notes: ['Enqueues a production-readiness-scan job on the existing intelligence queue.'],
  },
  {
    key: 'intelligence.ai_usage',
    method: 'GET',
    path: '/api/intelligence/ai-usage',
    status: 'real',
    category: 'intelligence',
    usesPrisma: true,
    tenantScoped: true,
    usesGuardRoute: true,
    notes: ['Aggregates AIRun.tokenUsage per tenant; default trailing 30-day window.'],
  },
  {
    key: 'system.queues.failed',
    method: 'GET',
    path: '/api/system/queues/:name/failed',
    status: 'real',
    category: 'system',
    usesPrisma: false,
    tenantScoped: true,
    usesGuardRoute: true,
    notes: ['Read-only DLQ inspection over BullMQ failed sets; allowlist-validated queue name.'],
  },
];
