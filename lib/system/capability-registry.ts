/**
 * Capability registry — canonical inventory of every production capability
 * ConnectED claims to deliver. Exposes status, scope, audit/observability
 * flags, and production-readiness notes for each capability so operators
 * and reviewers can see what is actually built vs. partial vs. missing.
 *
 * Differs from FUNCTION_REGISTRY: function-registry catalogs function
 * boundaries (routes/services) with a single productionReady boolean.
 * Capability-registry catalogs higher-level capabilities with a status
 * enum, multiple permission requirements, and readiness notes.
 */

export type CapabilityStatus =
  | 'implemented'
  | 'partial'
  | 'missing'
  | 'disabled'
  | 'deprecated';

export type CapabilityCategory =
  | 'platform'
  | 'auth'
  | 'rbac'
  | 'lms'
  | 'dashboard'
  | 'analytics'
  | 'business_intelligence'
  | 'academic_intelligence'
  | 'ai'
  | 'agent'
  | 'integrity'
  | 'communication'
  | 'integration'
  | 'webhook'
  | 'upload'
  | 'job'
  | 'observability';

export interface CapabilityContract {
  key: string;
  category: CapabilityCategory;
  title: string;
  description: string;
  status: CapabilityStatus;
  routes: string[];
  modules: string[];
  requiredPermissions: Array<{
    resource: string;
    action: string;
    scope: 'own' | 'school' | 'global';
  }>;
  tenantScoped: boolean;
  audited: boolean;
  asyncCapable: boolean;
  requiresExternalProvider: boolean;
  productionReadinessNotes: string[];
}

export const CAPABILITY_REGISTRY: CapabilityContract[] = [
  {
    key: 'platform.domain-crud',
    category: 'platform',
    title: 'Generic Domain CRUD',
    description: 'Tenant-scoped CRUD for configured LMS domain resources.',
    status: 'implemented',
    routes: ['/api/domain/:resource', '/api/domain/:resource/:id'],
    modules: ['lib/domain/service.ts', 'lib/domain/config.ts'],
    requiredPermissions: [{ resource: 'dynamic', action: 'dynamic', scope: 'school' }],
    tenantScoped: true,
    audited: true,
    asyncCapable: false,
    requiresExternalProvider: false,
    productionReadinessNotes: [
      'rbac-domain-consistency test guards that every domain rbacResource has at least one permission.',
    ],
  },
  {
    key: 'intelligence.business',
    category: 'business_intelligence',
    title: 'Business Intelligence',
    description: 'Operational school intelligence: enrollment, workload, attendance, integrity flags, and risk distribution.',
    status: 'implemented',
    routes: ['/api/intelligence/business'],
    modules: ['lib/intelligence/business-engine.ts'],
    requiredPermissions: [{ resource: 'analytics', action: 'read', scope: 'school' }],
    tenantScoped: true,
    audited: true,
    asyncCapable: true,
    requiresExternalProvider: false,
    productionReadinessNotes: [
      'Snapshot persistence available via ?persist=true.',
      'Also runnable async via the intelligence queue (business-intelligence job).',
    ],
  },
  {
    key: 'intelligence.academic',
    category: 'academic_intelligence',
    title: 'Academic Intelligence',
    description: 'Academic risk, student signals, intervention insights with optional student/course filtering.',
    status: 'implemented',
    routes: ['/api/intelligence/academic'],
    modules: ['lib/intelligence/academic-engine.ts'],
    requiredPermissions: [{ resource: 'analytics', action: 'read', scope: 'school' }],
    tenantScoped: true,
    audited: true,
    asyncCapable: true,
    requiresExternalProvider: false,
    productionReadinessNotes: [
      'LLMs do not compute authoritative risk; all metrics are deterministic.',
      'Intervention recommendations derived from deterministic signals.',
    ],
  },
  {
    key: 'intelligence.risk',
    category: 'analytics',
    title: 'Deterministic Student Risk',
    description: 'Per-student risk scoring with factor breakdown and persisted RiskScore rows.',
    status: 'implemented',
    routes: ['/api/intelligence/risk'],
    modules: ['lib/intelligence/risk-engine.ts'],
    requiredPermissions: [{ resource: 'analytics', action: 'read', scope: 'school' }],
    tenantScoped: true,
    audited: true,
    asyncCapable: true,
    requiresExternalProvider: false,
    productionReadinessNotes: [
      'Risk score is computed by deterministic engine; LLMs may explain but never compute.',
    ],
  },
  {
    key: 'intelligence.recommendations',
    category: 'analytics',
    title: 'Recommendation Ranking',
    description: 'Ranks recommended actions across the latest business/academic/risk snapshots.',
    status: 'implemented',
    routes: ['/api/intelligence/recommendations'],
    modules: ['lib/intelligence/recommendation-engine.ts'],
    requiredPermissions: [{ resource: 'analytics', action: 'read', scope: 'school' }],
    tenantScoped: true,
    audited: true,
    asyncCapable: false,
    requiresExternalProvider: false,
    productionReadinessNotes: [],
  },
  {
    key: 'intelligence.insights',
    category: 'analytics',
    title: 'Insight Cards',
    description: 'Lists and updates InsightCard rows (open | acknowledged | resolved | dismissed).',
    status: 'implemented',
    routes: ['/api/intelligence/insights', '/api/intelligence/insights/:id'],
    modules: ['app/api/intelligence/insights/route.ts'],
    requiredPermissions: [
      { resource: 'analytics', action: 'read', scope: 'school' },
      { resource: 'analytics', action: 'write', scope: 'school' },
    ],
    tenantScoped: true,
    audited: true,
    asyncCapable: false,
    requiresExternalProvider: false,
    productionReadinessNotes: [],
  },
  {
    key: 'intelligence.jobs',
    category: 'job',
    title: 'Intelligence Job Enqueue + Status',
    description: 'Enqueues background intelligence jobs and reports per-job status from the BullMQ intelligence queue.',
    status: 'implemented',
    routes: ['/api/intelligence/jobs', '/api/intelligence/jobs/:jobId'],
    modules: ['lib/jobs/intelligence-queue.ts', 'lib/jobs/workers/intelligence.worker.ts'],
    requiredPermissions: [{ resource: 'analytics', action: 'read', scope: 'school' }],
    tenantScoped: true,
    audited: true,
    asyncCapable: true,
    requiresExternalProvider: false,
    productionReadinessNotes: [
      'Worker handles business-intelligence, academic-intelligence, student-risk, agent-run.',
    ],
  },
  {
    key: 'ai.tutor',
    category: 'ai',
    title: 'AI Tutor',
    description: 'Context-grounded tutor and study-plan generation via runTutorEngine.',
    status: 'implemented',
    routes: ['/api/ai/tutor'],
    modules: ['lib/ai/tutor-engine.ts', 'lib/ai/provider.ts', 'lib/ai/safety.ts'],
    requiredPermissions: [{ resource: 'ai', action: 'use', scope: 'own' }],
    tenantScoped: true,
    audited: true,
    asyncCapable: false,
    requiresExternalProvider: true,
    productionReadinessNotes: [
      'Fails closed when no AI provider is configured (assertAIConfigured).',
      'Provider/model provenance returned with every response.',
      'Production demo AI gated behind DEMO_MODE_BREAK_GLASS in lib/env.ts.',
    ],
  },
  {
    key: 'ai.agents',
    category: 'agent',
    title: 'AI Agent Orchestration',
    description: 'Durable AI agent runs with approved tools, persisted tool calls, and autonomy controls.',
    status: 'implemented',
    routes: ['/api/ai/agents/run', '/api/ai/agents/:runId'],
    modules: ['lib/ai/agent-registry.ts', 'lib/ai/agent-orchestrator.ts', 'lib/ai/agent-tools.ts'],
    requiredPermissions: [{ resource: 'ai', action: 'use', scope: 'school' }],
    tenantScoped: true,
    audited: true,
    asyncCapable: true,
    requiresExternalProvider: false,
    productionReadinessNotes: [
      'Tool registry restricts agent capabilities to deterministic engines plus optional LLM explanation.',
      'Default autonomy is assistive; uncontrolled execute is not exposed.',
    ],
  },
  {
    key: 'intelligence.interventions',
    category: 'analytics',
    title: 'Intervention Recommendations',
    description:
      'Deterministic MTSS/RTI intervention recommendations grounded in attendance, grade, submission, and integrity risk factors.',
    status: 'implemented',
    routes: [
      '/api/intelligence/interventions/recommend',
      '/api/intelligence/interventions/create',
    ],
    modules: ['lib/intelligence/intervention-engine.ts'],
    requiredPermissions: [{ resource: 'risk', action: 'write', scope: 'school' }],
    tenantScoped: true,
    audited: true,
    asyncCapable: false,
    requiresExternalProvider: false,
    productionReadinessNotes: [
      'Recommendations are derived from deterministic risk factors; LLMs are not used to score risk.',
      'Persistence uses the existing Intervention model.',
    ],
  },
  {
    key: 'intelligence.standards-mastery',
    category: 'academic_intelligence',
    title: 'Standards Mastery Analysis',
    description:
      'Identifies standard-level mastery gaps and surfaces recommended next steps for targeted practice.',
    status: 'implemented',
    routes: ['/api/intelligence/standards-mastery'],
    modules: ['lib/intelligence/standards-mastery-engine.ts'],
    requiredPermissions: [{ resource: 'analytics', action: 'read', scope: 'school' }],
    tenantScoped: true,
    audited: true,
    asyncCapable: false,
    requiresExternalProvider: false,
    productionReadinessNotes: [
      'Reads only existing StandardMastery rows; does not synthesize mastery via LLM.',
    ],
  },
  {
    key: 'ai.parent-communication',
    category: 'ai',
    title: 'Parent Communication Drafting',
    description:
      'Drafts parent-safe communications from approved school facts (risk, attendance, submissions); teacher review required before send.',
    status: 'implemented',
    routes: ['/api/ai/parent-communication'],
    modules: ['lib/ai/parent-communication.ts'],
    requiredPermissions: [{ resource: 'message', action: 'write', scope: 'own' }],
    tenantScoped: true,
    audited: true,
    asyncCapable: false,
    requiresExternalProvider: true,
    productionReadinessNotes: [
      'Fails closed if no AI provider configured.',
      'Returns provider/model provenance; never speculates outside supplied facts.',
    ],
  },
  {
    key: 'system.competitive-advantages',
    category: 'platform',
    title: 'Competitive Advantage Registry',
    description:
      'Machine-readable map of differentiating capabilities and their proof modules.',
    status: 'implemented',
    routes: ['/api/system/competitive-advantages'],
    modules: ['lib/system/competitive-advantage-registry.ts'],
    requiredPermissions: [{ resource: 'audit', action: 'read', scope: 'school' }],
    tenantScoped: true,
    audited: true,
    asyncCapable: false,
    requiresExternalProvider: false,
    productionReadinessNotes: [
      'Audit-readable inventory of moats; complements capability-registry for differentiation.',
    ],
  },
  {
    key: 'integrity.plagiarism',
    category: 'integrity',
    title: 'Plagiarism Check',
    description: 'Deterministic shingle/LCS engine with optional Turnitin integration path and FERPA audit logging.',
    status: 'implemented',
    routes: ['/api/plagiarism/check'],
    modules: ['lib/integrity/plagiarism.ts'],
    requiredPermissions: [{ resource: 'integrity', action: 'read', scope: 'school' }],
    tenantScoped: true,
    audited: true,
    asyncCapable: false,
    requiresExternalProvider: false,
    productionReadinessNotes: [
      'Routes through runIntegrationOperation when TURNITIN_API_KEY is configured in production.',
    ],
  },
  {
    key: 'integration.status',
    category: 'integration',
    title: 'Integration Status',
    description: 'Lists configured integrations without leaking secrets (id, type, name, status, sync timestamps).',
    status: 'implemented',
    routes: ['/api/integrations/status'],
    modules: ['app/api/integrations/status/route.ts'],
    requiredPermissions: [{ resource: 'integration', action: 'read', scope: 'school' }],
    tenantScoped: true,
    audited: true,
    asyncCapable: false,
    requiresExternalProvider: false,
    productionReadinessNotes: ['Encrypted Integration.config is never returned.'],
  },
  {
    key: 'webhook.dispatch',
    category: 'webhook',
    title: 'Webhook Dispatch',
    description: 'Queues webhook fan-out via BullMQ with exponential-backoff retries.',
    status: 'implemented',
    routes: ['/api/webhooks/dispatch'],
    modules: ['lib/jobs/queues.ts', 'lib/jobs/workers/webhook.worker.ts'],
    requiredPermissions: [{ resource: 'webhook', action: 'write', scope: 'school' }],
    tenantScoped: true,
    audited: true,
    asyncCapable: true,
    requiresExternalProvider: false,
    productionReadinessNotes: [
      'Internal dispatch requires X-Internal-Secret in production.',
    ],
  },
];
