/**
 * Function registry — declarative catalog of every production capability
 * boundary in ConnectED. Used by GET /api/system/functions to prove what
 * is actually built, tenant-scoped, audited, and production-ready.
 *
 * Each entry should reflect reality: only set productionReady=true when
 * the route + service + RBAC + audit path is complete and wired.
 */

export type FunctionCategory =
  | 'auth'
  | 'rbac'
  | 'domain'
  | 'dashboard'
  | 'analytics'
  | 'business_intelligence'
  | 'academic_intelligence'
  | 'ai'
  | 'agent'
  | 'integrity'
  | 'messaging'
  | 'notification'
  | 'upload'
  | 'integration'
  | 'webhook'
  | 'job'
  | 'observability';

export interface FunctionContract {
  key: string;
  category: FunctionCategory;
  title: string;
  description: string;
  route?: string;
  service?: string;
  engine?: string;
  requiredPermission?: {
    resource: string;
    action: string;
    scope: 'own' | 'school' | 'global';
  };
  tenantScoped: boolean;
  audited: boolean;
  asyncCapable: boolean;
  productionReady: boolean;
}

export const FUNCTION_REGISTRY: FunctionContract[] = [
  {
    key: 'domain.crud',
    category: 'domain',
    title: 'Generic Domain CRUD',
    description: 'Tenant-scoped CRUD for LMS domain resources via the shared domain service.',
    route: '/api/domain/:resource',
    service: 'lib/domain/service.ts',
    requiredPermission: { resource: 'dynamic', action: 'dynamic', scope: 'school' },
    tenantScoped: true,
    audited: true,
    asyncCapable: false,
    productionReady: true,
  },
  {
    key: 'ai.tutor',
    category: 'ai',
    title: 'AI Tutor',
    description: 'Context-grounded tutor and study-plan generation via runTutorEngine.',
    route: '/api/ai/tutor',
    service: 'lib/ai/tutor-engine.ts',
    requiredPermission: { resource: 'ai', action: 'use', scope: 'own' },
    tenantScoped: true,
    audited: true,
    asyncCapable: false,
    productionReady: true,
  },
  {
    key: 'ai.essay',
    category: 'ai',
    title: 'AI Essay Feedback',
    description: 'Structured essay feedback grounded in stored submissions.',
    route: '/api/ai/essay',
    service: 'app/api/ai/essay/route.ts',
    requiredPermission: { resource: 'ai', action: 'use', scope: 'own' },
    tenantScoped: true,
    audited: true,
    asyncCapable: false,
    productionReady: true,
  },
  {
    key: 'ai.agents.run',
    category: 'agent',
    title: 'AI Agent Run',
    description: 'Orchestrated agent execution with tool registry, run persistence, and tool-call tracing.',
    route: '/api/ai/agents/run',
    service: 'lib/ai/agent-orchestrator.ts',
    requiredPermission: { resource: 'ai', action: 'use', scope: 'school' },
    tenantScoped: true,
    audited: true,
    asyncCapable: true,
    productionReady: true,
  },
  {
    key: 'intelligence.business',
    category: 'business_intelligence',
    title: 'Business Intelligence',
    description: 'Deterministic operational intelligence for school administrators.',
    route: '/api/intelligence/business',
    engine: 'lib/intelligence/business-engine.ts',
    requiredPermission: { resource: 'analytics', action: 'read', scope: 'school' },
    tenantScoped: true,
    audited: true,
    asyncCapable: true,
    productionReady: true,
  },
  {
    key: 'intelligence.academic',
    category: 'academic_intelligence',
    title: 'Academic Intelligence',
    description: 'Academic risk, intervention, and learning-signal analysis.',
    route: '/api/intelligence/academic',
    engine: 'lib/intelligence/academic-engine.ts',
    requiredPermission: { resource: 'analytics', action: 'read', scope: 'school' },
    tenantScoped: true,
    audited: true,
    asyncCapable: true,
    productionReady: true,
  },
  {
    key: 'intelligence.risk',
    category: 'analytics',
    title: 'Student Risk Engine',
    description: 'Per-student deterministic risk scoring with factor breakdown and persisted RiskScore rows.',
    route: '/api/intelligence/risk',
    engine: 'lib/intelligence/risk-engine.ts',
    requiredPermission: { resource: 'analytics', action: 'read', scope: 'school' },
    tenantScoped: true,
    audited: true,
    asyncCapable: true,
    productionReady: true,
  },
  {
    key: 'intelligence.recommendations',
    category: 'analytics',
    title: 'Intelligence Recommendations',
    description: 'Ranks recommended actions across the latest business/academic/risk snapshots.',
    route: '/api/intelligence/recommendations',
    engine: 'lib/intelligence/recommendation-engine.ts',
    requiredPermission: { resource: 'analytics', action: 'read', scope: 'school' },
    tenantScoped: true,
    audited: true,
    asyncCapable: false,
    productionReady: true,
  },
  {
    key: 'intelligence.jobs',
    category: 'job',
    title: 'Intelligence Job Enqueue',
    description: 'Enqueues background intelligence jobs via the BullMQ intelligence queue.',
    route: '/api/intelligence/jobs',
    service: 'lib/jobs/intelligence-queue.ts',
    requiredPermission: { resource: 'analytics', action: 'read', scope: 'school' },
    tenantScoped: true,
    audited: true,
    asyncCapable: true,
    productionReady: true,
  },
  {
    key: 'integrity.plagiarism',
    category: 'integrity',
    title: 'Plagiarism Check',
    description: 'Deterministic similarity engine with optional Turnitin integration path and FERPA audit logging.',
    route: '/api/plagiarism/check',
    service: 'lib/integrity/plagiarism.ts',
    requiredPermission: { resource: 'integrity', action: 'read', scope: 'school' },
    tenantScoped: true,
    audited: true,
    asyncCapable: false,
    productionReady: true,
  },
  {
    key: 'webhook.dispatch',
    category: 'webhook',
    title: 'Webhook Dispatch',
    description: 'Queues webhook fan-out via BullMQ with exponential-backoff retries.',
    route: '/api/webhooks/dispatch',
    service: 'lib/jobs/queues.ts',
    requiredPermission: { resource: 'webhook', action: 'write', scope: 'school' },
    tenantScoped: true,
    audited: true,
    asyncCapable: true,
    productionReady: true,
  },
];
