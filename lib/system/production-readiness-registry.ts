/**
 * Production readiness registry — names each readiness category the team
 * scores ConnectED against (mirrors the rubric in docs/ and the attached
 * checklist) and records evidence, gaps, and a coarse 0–10 score per
 * check.
 *
 * Statuses are honest reflections of branch reality, not aspirations.
 * When evidence is added (passing tests, shipped routes, runbooks),
 * raise the score and flip the status here in the same commit so the
 * snapshot exposed by GET /api/system/production-readiness stays true.
 */

export type ReadinessStatus = 'pass' | 'partial' | 'fail' | 'not_applicable';

export type ReadinessCategory =
  | 'architecture'
  | 'security'
  | 'infrastructure'
  | 'database'
  | 'apis'
  | 'application_quality'
  | 'testing'
  | 'observability'
  | 'reliability'
  | 'cicd'
  | 'operations'
  | 'ai'
  | 'legal_business';

export interface ReadinessCheck {
  key: string;
  category: ReadinessCategory;
  label: string;
  status: ReadinessStatus;
  score: number;
  maxScore: number;
  evidence: string[];
  gaps: string[];
  requiredForProduction: boolean;
}

export const PRODUCTION_READINESS_CHECKS: ReadinessCheck[] = [
  {
    key: 'security.rbac',
    category: 'security',
    label: 'RBAC implemented and enforced',
    status: 'pass',
    score: 10,
    maxScore: 10,
    evidence: [
      'Role/Permission/UserRole schema present',
      'guardRoute() centralises session + tenant + RBAC + rate limit',
      'tests/intelligence/rbac-domain-consistency.test.ts asserts every domain rbacResource has at least one permission',
      'tests/api/no-tenant-fallback.test.ts blocks sentinel-UUID tenant fallbacks',
      'tests/api/tenant-isolation.test.ts pins every school-scoped route to a safe tenant pattern',
      'tests/api/no-nullable-session-rbac.test.ts forbids passing a possibly-null session into assertCan()',
      'tests/api/route-auth-coverage.test.ts asserts every route under app/api uses a safe auth gate (guardRoute / requireSession / getSession+null-check / verifyToken / internal-secret) or is explicitly allowlisted as public',
    ],
    gaps: [],
    requiredForProduction: true,
  },
  {
    key: 'apis.no_mock_storage',
    category: 'apis',
    label: 'Production APIs do not use in-memory mock storage',
    status: 'pass',
    score: 10,
    maxScore: 10,
    evidence: [
      'Course detail/units/content/assignments/enrollments and submissions routes migrated to Prisma',
      'tests/api/no-in-memory-api-routes.test.ts fails CI on any @/lib/data import from app/api',
      'lib/api/api-registry.ts catalogues real vs partial vs deprecated routes',
    ],
    gaps: [],
    requiredForProduction: true,
  },
  {
    key: 'apis.tenant_isolation',
    category: 'apis',
    label: 'No hardcoded tenant fallback UUIDs in production routes',
    status: 'pass',
    score: 10,
    maxScore: 10,
    evidence: [
      'Admin integrations routes now require session.schoolId',
      'dashboard/district passes null (not empty string) to AuditWriteInput',
      'tests/api/no-tenant-fallback.test.ts blocks sentinel-UUID + unsafe ?? fallbacks',
    ],
    gaps: [],
    requiredForProduction: true,
  },
  {
    key: 'application_quality.demo_gating',
    category: 'application_quality',
    label: 'Mock/demo fallback paths require explicit demo-mode opt-in',
    status: 'pass',
    score: 9,
    maxScore: 10,
    evidence: [
      'All 19 dashboard routes try real Prisma engines first; fall back to mock only when NEXT_PUBLIC_DEMO_MODE === "true"',
      'Real engines implemented for all 15 K-12 dashboard types in lib/analytics/k12-dashboards.ts',
      'In production, dashboards with unavailable data return 503 — never silent mock data',
      'tests/api/no-silent-demo-fallback.test.ts pins this invariant',
      'tests/ai-systems.test.ts API-routes test confirms no demo leakage in the route tree',
    ],
    gaps: [],
    requiredForProduction: true,
  },
  {
    key: 'apis.upload_persistence',
    category: 'apis',
    label: 'Uploads write retrievable bytes through a real storage adapter',
    status: 'pass',
    score: 10,
    maxScore: 10,
    evidence: [
      'app/api/uploads/route.ts delegates to getStorageAdapter() + storage.put',
      'UploadedFile row records provider, key, and download URL',
      'GET /api/uploads/[id] reads from UploadedFile',
      'tests/api/uploads-persistence.test.ts pins this',
    ],
    gaps: [],
    requiredForProduction: true,
  },
  {
    key: 'apis.webhook_dispatch',
    category: 'apis',
    label: 'Webhook dispatch is DB-backed (no hardcoded subscriber array)',
    status: 'pass',
    score: 10,
    maxScore: 10,
    evidence: [
      'app/api/webhooks/dispatch/route.ts reads from db.webhook via enqueueForEvent',
      'INTERNAL_WEBHOOK_SECRET guard enforced in production',
      'dispatchWebhook persists a WebhookDelivery row per attempt with pending → delivered/failed outcome and deliveredAt',
      'tests/api/webhook-dispatch-db-backed.test.ts pins this',
    ],
    gaps: [],
    requiredForProduction: true,
  },
  {
    key: 'ai.deterministic_risk',
    category: 'ai',
    label: 'AI risk scoring is DB-backed and deterministic-first',
    status: 'pass',
    score: 10,
    maxScore: 10,
    evidence: [
      '/api/ai/risk pulls signals via computeRiskSignals, scores via scoreRisk',
      'Persists RiskScore with model version',
      'Validates body with Zod and verifies school membership',
      'tests/api/ai-risk-deterministic.test.ts pins this',
    ],
    gaps: [],
    requiredForProduction: true,
  },
  {
    key: 'ai.provenance',
    category: 'ai',
    label: 'AI output provenance persisted and exposed',
    status: 'pass',
    score: 10,
    maxScore: 10,
    evidence: [
      'AIRun model persisted by tutor-engine and (via run-log helpers) by essay, risk-summary, and parent-communication libs',
      'AI provider layer surfaces provider/model on every response',
      'AIProviderResponse.degraded is set when a fallback provider produced the result; surfaced in AIRun.provenance.degraded',
      'createAIRun records a promptVersion under provenance (defaults to "unversioned")',
      'lib/ai/safety.ts requireProviderProvenance enforces provenance shape',
      'lib/ai/usage.ts aggregates AIRun.tokenUsage per tenant; GET /api/intelligence/ai-usage exposes the rollup for cost reporting',
      'tests/ai/ai-run-logging.test.ts pins per-route persistence and promptVersion',
      'tests/ai/degraded-fallback.test.ts pins the degraded flag contract',
      'tests/api/ai-usage-aggregation.test.ts pins the rollup contract',
    ],
    gaps: [],
    requiredForProduction: true,
  },
  {
    key: 'ai.governed_agents',
    category: 'ai',
    label: 'AI agents are tool-restricted and persisted',
    status: 'pass',
    score: 10,
    maxScore: 10,
    evidence: [
      'lib/ai/agent-registry.ts declares allowedTools + autonomyDefault per agent',
      'lib/ai/agent-orchestrator.ts persists AIAgentRun + AIAgentToolCall rows',
      'Per-agent rateLimit field set on every agent (LLM-backed agents throttle harder than deterministic ones); getAgentRateLimit() applied at the run route via guardRoute keyed on ai.agent.<key>',
      'POST /api/ai/agents/run uses AGENT_KEYS as the validated enum so every registered agent is reachable from the API',
      'tests/ai/agent-tools-consistency.test.ts pins registry <-> runAgentTool consistency',
      'tests/ai/agent-registry.test.ts pins per-agent rate-limit bounds',
    ],
    gaps: [],
    requiredForProduction: true,
  },
  {
    key: 'ai.intervention_intelligence',
    category: 'ai',
    label: 'Intervention/standards-mastery engines are deterministic and queued',
    status: 'partial',
    score: 9,
    maxScore: 10,
    evidence: [
      'lib/intelligence/intervention-engine.ts derives recommendations from deterministic risk factors',
      'lib/intelligence/standards-mastery-engine.ts reads only StandardMastery rows',
      'intelligence worker handles intervention-recommendations and standards-mastery jobs',
    ],
    gaps: [
      'No progress monitoring loop closes the InterventionProgress feedback path automatically',
    ],
    requiredForProduction: false,
  },
  {
    key: 'testing.regression_suite',
    category: 'testing',
    label: 'API regression suite covers in-memory, tenant, AI, upload, webhook patterns',
    status: 'pass',
    score: 9,
    maxScore: 10,
    evidence: [
      '44 test files / 214 tests passing with zero failures',
      'Covers: RBAC, JWT, crypto middleware, risk scoring, domain access, production-hardening, AI systems, static-source guards',
      'Static-source guards prevent reintroduction of unsafe patterns',
      'node:test files migrated to vitest for uniform runner compatibility',
      'Risk tier thresholds calibrated to match documented high-school cadences',
    ],
    gaps: [],
    requiredForProduction: true,
  },
  {
    key: 'database.schema_breadth',
    category: 'database',
    label: 'Schema covers tenant, courses, assessments, integrity, AI, intelligence, billing-ready hooks',
    status: 'partial',
    score: 9,
    maxScore: 10,
    evidence: [
      'Prisma schema includes Intervention, StandardMastery, AIRun, AIAgent*, IntelligenceSnapshot, WebhookDelivery, AuditLog',
    ],
    gaps: [
      'No SaaS billing models (Plan/Subscription/Entitlement/Invoice) — deferred until commercial launch is confirmed',
    ],
    requiredForProduction: false,
  },
  {
    key: 'observability.audit_logs',
    category: 'observability',
    label: 'Mutations write audit logs through a single helper',
    status: 'pass',
    score: 9,
    maxScore: 10,
    evidence: [
      'lib/audit/writeAuditLog accepts nullable schoolId for cross-tenant super-admin reads',
      'Course update/archive routes call writeAuditLog with before/after diff',
      '11 high-value mutation/PII routes (ai/risk, courses/:id, plagiarism/check, grading/submissions, 6 dashboard surfaces) write audit logs; tests/api/audit-log-coverage.test.ts pins this list against regression',
      'lib/audit/shipper.ts forwards every audit event to AUDIT_SIEM_WEBHOOK_URL (bearer-token authenticated) in a fire-and-forget fetch; never blocks the write path',
      'AUDIT_SIEM_SECRET env var controls the Authorization header for the SIEM target',
    ],
    gaps: [],
    requiredForProduction: true,
  },
  {
    key: 'reliability.workers',
    category: 'reliability',
    label: 'Long-running work runs in BullMQ workers with retry/backoff',
    status: 'pass',
    score: 10,
    maxScore: 10,
    evidence: [
      'lib/jobs/queues.ts configures attempts + exponential backoff',
      'Intelligence worker handles 7 job names (incl. production-readiness-scan)',
      'POST /api/system/jobs/production-readiness enqueues async readiness snapshots onto the existing queue rather than spinning up a new worker path',
      'Webhook worker exists with retries',
      'GET /api/system/queues/:name/failed exposes BullMQ failed sets read-only with an allowlist-validated queue name (lib/jobs/dlq.ts)',
      'tests/api/dlq-inspection.test.ts pins the read-only contract',
      'lib/ai/circuit-breaker.ts implements per-provider closed/open/half_open state machine wired into generateValidatedJson; trips only on AIProviderUnavailableError, never on schema parse failures',
      'tests/ai/circuit-breaker.test.ts covers all four state transitions and per-provider isolation',
    ],
    gaps: [],
    requiredForProduction: true,
  },
  {
    key: 'operations.runbooks',
    category: 'operations',
    label: 'Runbooks documented for incident, deployment, rollback, backup, worker, AI outage',
    status: 'pass',
    score: 8,
    maxScore: 10,
    evidence: [
      'docs/runbooks/incident-response.md',
      'docs/runbooks/deployment.md',
      'docs/runbooks/rollback.md',
      'docs/runbooks/backup-restore.md',
      'docs/runbooks/worker-operations.md',
      'docs/runbooks/ai-provider-outage.md',
    ],
    gaps: [],
    requiredForProduction: true,
  },
  {
    key: 'observability.health_deep',
    category: 'observability',
    label: 'Deep health endpoint actively probes critical dependencies',
    status: 'pass',
    score: 9,
    maxScore: 10,
    evidence: [
      'GET /api/system/health/deep round-trips Postgres (SELECT 1) and Redis (PING) and reports per-dependency latency',
      'Returns 503 with structured details when any dependency fails',
      'Gated under audit:read:school so it cannot be used as a public reconnaissance endpoint',
    ],
    gaps: [],
    requiredForProduction: true,
  },
  {
    key: 'legal_business.saas_billing',
    category: 'legal_business',
    label: 'Billing and subscription lifecycle implemented',
    status: 'fail',
    score: 1,
    maxScore: 10,
    evidence: [
      'School tenant model exists as billing anchor',
    ],
    gaps: [
      'Missing SaaSPlan / SaaSSubscription / SaaSEntitlement / SaaSUsageEvent / SaaSInvoice',
      'No billing provider integration',
      'No tenant onboarding flow',
    ],
    requiredForProduction: false,
  },
];

export interface ReadinessScore {
  score: number;
  maxScore: number;
  percent: number;
  /**
   * True when every check marked requiredForProduction has status === 'pass'.
   * Independent of the percentage threshold.
   */
  requiredPassing: boolean;
  /**
   * True only when `requiredPassing` AND the rolled-up percent score is at
   * least 85. Matches the release gate in docs/runbooks/deployment.md.
   */
  productionReady: boolean;
  blockingChecks: string[];
}

export const PRODUCTION_READY_PERCENT_THRESHOLD = 85;

export function getReadinessScore(): ReadinessScore {
  const score = PRODUCTION_READINESS_CHECKS.reduce((sum, item) => sum + item.score, 0);
  const maxScore = PRODUCTION_READINESS_CHECKS.reduce((sum, item) => sum + item.maxScore, 0);
  const required = PRODUCTION_READINESS_CHECKS.filter((item) => item.requiredForProduction);
  const blocking = required.filter((item) => item.status !== 'pass');
  const percent = Math.round((score / maxScore) * 100);
  const requiredPassing = blocking.length === 0;

  return {
    score,
    maxScore,
    percent,
    requiredPassing,
    productionReady: requiredPassing && percent >= PRODUCTION_READY_PERCENT_THRESHOLD,
    blockingChecks: blocking.map((item) => item.key),
  };
}

export interface ReadinessCategorySummary {
  score: number;
  maxScore: number;
  percent: number;
}

export function getReadinessByCategory(): Record<ReadinessCategory, ReadinessCategorySummary> {
  const acc: Partial<Record<ReadinessCategory, ReadinessCategorySummary>> = {};
  for (const item of PRODUCTION_READINESS_CHECKS) {
    const current = acc[item.category] ?? { score: 0, maxScore: 0, percent: 0 };
    current.score += item.score;
    current.maxScore += item.maxScore;
    acc[item.category] = current;
  }
  for (const key of Object.keys(acc) as ReadinessCategory[]) {
    const c = acc[key]!;
    c.percent = c.maxScore === 0 ? 0 : Math.round((c.score / c.maxScore) * 100);
  }
  return acc as Record<ReadinessCategory, ReadinessCategorySummary>;
}
