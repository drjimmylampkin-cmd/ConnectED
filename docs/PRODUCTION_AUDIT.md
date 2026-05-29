# ConnectED — Production Readiness Audit

> **Scope.** Current production-readiness assessment for the ConnectED LMS codebase using the enterprise production-readiness checklist supplied by the product owner. The checklist requires the application to be functional, secure, observable, maintainable, scalable, recoverable, and supportable before release.
>
> **Method.** Score the application across 13 readiness categories: architecture, security, infrastructure, database, APIs, application quality, testing, observability, reliability, CI/CD, operations, AI-specific readiness, and legal/business readiness. Distinguish confirmed current implementation from stale findings in earlier audits.
>
> **Updated.** 2026-05-28.
>
> **Current decision.** **NO-GO** for enterprise production.
>
> **Current score.** **66 / 100**.

---

## Executive summary

ConnectED has a strong enterprise LMS foundation: multi-tenant school architecture, a broad Prisma/PostgreSQL schema, RBAC, tenant-scoped domain services, audit logging, AI/intelligence persistence models, worker processes, and a cleaned-up AI tutor route. The codebase is no longer accurately described as only a scaffold.

However, the app is **not production-ready** under the production-readiness checklist. The biggest remaining blockers are proof and hardening gaps: tenant/API safety tests, no-mock production guarantees, AI run/provenance coverage, observability/operations evidence, SaaS billing/legal readiness, and final CI/security/backup/rollback validation.

The most important change from the earlier audit is that several previously listed issues are now fixed or materially improved:

- `app/api/ai/tutor/route.ts` is now a clean route that uses `guardRoute()` and delegates to `runTutorEngine()`.
- `lib/api/route-guard.ts` exists and enforces session, school context, RBAC, and optional rate limiting.
- `lib/rbac/permissions.ts` has been expanded with additional resources such as `ai`, `risk`, `integration`, `webhook`, `audit`, `department`, `term`, `profile`, `enrollment`, `session`, `permission`, and `family`.
- The Prisma schema already includes `IntelligenceSnapshot`, `InsightCard`, `AIRun`, `AIAgent`, `AIAgentRun`, and `AIAgentToolCall`.
- `lib/jobs/workers/intelligence.worker.ts` exists and is wired through `lib/jobs/worker.ts`; do not create a duplicate intelligence worker path.

---

## Readiness scorecard

| Category | Score | Status | Notes |
|---|---:|---|---|
| Architecture & Design | 7/10 | Partial | Core architecture is credible; final API contracts, data-flow diagrams, and failure-mode documentation still needed. |
| Security | 7/10 | Partial | Auth/RBAC/tenant foundations are strong; needs automated tenant isolation, permission-escalation, secret, and security tests. |
| Infrastructure | 5/10 | Partial | Worker/container patterns exist; production infrastructure, environment separation, DR, and runtime operations evidence are incomplete. |
| Database | 8/10 | Strong partial | Schema is broad and mature; needs migration rollback, backup, restore, query-plan, and connection-pooling proof. |
| APIs | 6/10 | Partial | Broad API surface and route guard exist; needs API registry/OpenAPI, consistency tests, no-mock guarantees, and external reliability policies. |
| Application Quality | 6/10 | Partial | Codebase is improving; mock/demo fallback behavior must be explicitly gated and regression-tested. |
| Testing | 4/10 | Weak partial | Test scripts exist, but enterprise-grade unit/integration/e2e/security/performance coverage is not yet proven. |
| Observability | 6/10 | Partial | Logging and request IDs exist; dashboards, alerts, tracing, redaction verification, and SLOs are needed. |
| Reliability | 5/10 | Partial | Workers exist; timeouts, retries, circuit breakers, graceful degradation, HA, and DR validation are incomplete. |
| CI/CD | 7/10 | Partial | CI skeleton exists; needs security/dependency scans, branch protection proof, deployment approvals, and rollback automation evidence. |
| Operations | 4/10 | Weak partial | Incident, deployment, rollback, backup/restore, support, and on-call runbooks are missing or not proven. |
| AI-Specific Readiness | 7/10 | Partial | Provider/agent direction is strong; needs full `AIRun` persistence, prompt/model version tracking, token/cost monitoring, fallback disclosure, and AI route tests. |
| Legal & Business | 4/10 | Weak partial | Privacy/Terms/AUP/Cookie policies, vendor risk, insurance, billing, subscription lifecycle, and refund workflows are incomplete. |

**Total: 66 / 100**

---

## Go / No-Go decision

**NO-GO.**

ConnectED should not be approved for enterprise production until the following release gate passes:

- Build succeeds.
- Lint succeeds.
- Typecheck succeeds.
- Unit and integration tests pass.
- Security scan passes.
- Critical vulnerabilities are resolved.
- Monitoring and alerting are active.
- Backups are verified.
- Restore is tested.
- Rollback is tested.
- No production placeholder/stub/mock/fake/simulated behavior remains.
- AI outputs expose provider/model/provenance and do not silently degrade.
- Tenant isolation tests pass.
- Documentation and runbooks are complete.
- Stakeholder signoff is obtained.

---

## Confirmed current strengths

### 1. Multi-tenant foundation

`School` is the tenant root and owns major platform resources, including users, courses, departments, integrations, webhooks, audit logs, uploaded files, intelligence snapshots, AI runs, and AI agents. This is a strong enterprise and SaaS foundation.

### 2. Auth/RBAC/route guard foundation

`guardRoute()` is present and should be the standard for new school-scoped APIs. It performs:

```txt
session -> school context -> RBAC -> optional rate limit
```

Older routes may safely keep an early-return pattern if they do:

```ts
const session = await getSession();
if (!session) return 401;
```

A mechanical refactor of every `getSession()` route to `guardRoute()` is not required. Refactor only confirmed unsafe routes.

### 3. AI tutor route fixed

`app/api/ai/tutor/route.ts` is no longer the corrupted duplicate-handler route from the earlier audit. It now validates input and delegates to `runTutorEngine()` after `guardRoute()`.

### 4. AI/intelligence database models exist

Do **not** duplicate these models:

```txt
IntelligenceSnapshot
InsightCard
AIRun
AIAgent
AIAgentRun
AIAgentToolCall
```

### 5. Intelligence worker exists

The canonical worker path is:

```txt
lib/jobs/workers/intelligence.worker.ts
```

It is wired through:

```txt
lib/jobs/worker.ts
```

Do **not** create:

```txt
lib/jobs/intelligence-worker.ts
lib/jobs/intelligence.worker.ts
```

---

## Remaining production blockers

### P0-1. API production-integrity proof is incomplete

The app needs automated tests proving:

```txt
No production API route imports lib/data in-memory stores.
No route uses a hardcoded schoolId fallback.
No nullable session is passed directly into assertCan().
All sensitive school-scoped routes enforce tenant isolation.
All major mutation routes audit appropriately.
```

Recommended tests:

```txt
tests/api/no-in-memory-api-routes.test.ts
tests/api/no-tenant-fallback.test.ts
tests/rbac/domain-config-consistency.test.ts
tests/api/no-nullable-session-rbac.test.ts
```

### P0-2. Mock/demo fallback behavior must be explicit

Production routes must not silently fall back to mock data. The only acceptable fallback pattern is:

```ts
if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
  return ok(getMockData());
}

throw new Error('Data unavailable');
```

Routes should not hide failing database or service queries behind implicit development mocks.

### P0-3. AI route provenance must be complete

Every AI route should persist or expose:

```txt
provider
model
mode
input
output
token usage
prompt version
provenance
degraded/fallback state
status/error
```

Use the existing `AIRun` model rather than creating new AI logging tables.

### P0-4. Testing depth is insufficient for enterprise release

Minimum additional test classes:

```txt
tenant isolation tests
RBAC permission-escalation tests
AI provenance tests
AI provider failure/fallback tests
agent run/tool-call persistence tests
upload persistence tests
webhook delivery tests
submission lifecycle tests
notification fanout tests
SaaS entitlement tests, if commercial SaaS mode is enabled
E2E auth/admin/teacher/student workflows
```

### P1-1. SaaS commercial layer is incomplete

If ConnectED is sold as SaaS, add or verify:

```txt
SaaSPlan
SaaSSubscription
SaaSEntitlement
SaaSUsageEvent
SaaSInvoice
TenantOnboarding
```

And APIs:

```txt
GET /api/saas/plans
GET /api/saas/subscription
GET /api/saas/usage
GET/PATCH /api/saas/onboarding
GET /api/saas/capabilities
```

Do not implement fake Stripe. If no billing provider is configured, return a clear “billing provider not configured” response.

### P1-2. Operations and runbooks are missing

Required docs:

```txt
docs/runbooks/incident-response.md
docs/runbooks/deployment.md
docs/runbooks/rollback.md
docs/runbooks/backup-restore.md
docs/runbooks/worker-operations.md
docs/runbooks/ai-provider-outage.md
```

### P1-3. Observability needs production dashboards and alerts

Required monitoring:

```txt
HTTP error rate
request latency
worker failures
queue depth
AI provider failures
AI token/cost usage
database connection pool saturation
webhook delivery failure rate
upload failures
login failures/rate-limit events
```

---

## Required code additions

### 1. Production readiness registry

Add:

```txt
lib/system/production-readiness-registry.ts
app/api/system/production-readiness/route.ts
```

Purpose: expose current readiness checks, scores, evidence, and blockers to admins/superusers.

### 2. API safety tests

Add:

```txt
tests/api/no-in-memory-api-routes.test.ts
tests/api/no-tenant-fallback.test.ts
tests/rbac/domain-config-consistency.test.ts
tests/api/no-nullable-session-rbac.test.ts
```

### 3. AI run logging helper

Add:

```txt
lib/ai/run-log.ts
```

Use this across AI routes to persist `AIRun` rows.

### 4. Dashboard fallback tightening

Ensure all dashboard fallback paths use explicit demo mode only:

```ts
if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
  return ok(getMockData());
}

throw new Error('Data unavailable');
```

### 5. Worker bootstrap cleanup

In `lib/jobs/worker.ts`, update the catch log from a webhook-specific message to a generic worker-process message if not already fixed:

```ts
logger.error('failed to start worker process', {
  error: err instanceof Error ? err.message : String(err),
});
```

Optional cleanup:

```txt
lib/jobs/workers/index.ts
```

with barrel exports for workers.

---

## Verification commands

Run before any production claim:

```bash
npm ci
npx prisma format
npx prisma validate
npx prisma generate
npm run type-check
npm run lint
npm test
npm run test:integration
npm run build
```

Run safety scans:

```bash
rg -n "from '@/lib/data|from \"@/lib/data|lib/data" app/api
rg -n "session\.schoolId \?\?|00000000-0000-0000-0000-000000000099" app/api lib
rg -n "assertCan\(session" app/api
rg -n "DEMO_RESPONSES|getMock|NEXT_PUBLIC_DEMO_MODE" app/api lib/ai lib/intelligence
rg -n "TODO|FIXME|placeholder|stub|mock" app/api lib
rg -n "Math\.random\(|fake telemetry|simulated" app lib
```

The goal is not zero `getSession()`. The goal is zero unsafe patterns.

---

## Updated production-readiness implementation prompt

```text
You are working in drjimmylampkin-cmd/ConnectED.

Use docs/PRODUCTION_AUDIT.md as the current readiness standard.

Current status:
- Score: 66/100.
- Decision: NO-GO.

Important facts:
- guardRoute() already exists. Do not duplicate it.
- app/api/ai/tutor/route.ts is already clean. Do not rewrite unless tests fail.
- Prisma already has IntelligenceSnapshot, InsightCard, AIRun, AIAgent, AIAgentRun, AIAgentToolCall. Do not duplicate these models.
- Canonical intelligence worker path is lib/jobs/workers/intelligence.worker.ts. Do not create a duplicate worker.
- Do not mechanically refactor every getSession() route. Patch only confirmed unsafe routes.

Tasks:
1. Add production-readiness registry and API:
   - lib/system/production-readiness-registry.ts
   - app/api/system/production-readiness/route.ts

2. Add API safety tests:
   - tests/api/no-in-memory-api-routes.test.ts
   - tests/api/no-tenant-fallback.test.ts
   - tests/api/no-nullable-session-rbac.test.ts
   - tests/rbac/domain-config-consistency.test.ts

3. Tighten mock/demo fallback behavior:
   - Mock fallback only when NEXT_PUBLIC_DEMO_MODE === "true".
   - No hidden fallback behavior in production paths.

4. Add AI run logging:
   - lib/ai/run-log.ts
   - Use AIRun in every AI route.

5. Verify uploads and webhooks:
   - Do not rewrite if already real.
   - Add tests proving upload content is retrievable and webhooks dispatch from the Webhook table with WebhookDelivery rows.

6. If commercial SaaS launch is in scope, add SaaS models and APIs:
   - SaaSPlan, SaaSSubscription, SaaSEntitlement, SaaSUsageEvent, SaaSInvoice, TenantOnboarding.
   - /api/saas/plans, /api/saas/subscription, /api/saas/usage, /api/saas/onboarding, /api/saas/capabilities.
   - No fake Stripe.

7. Run:
   npm ci
   npx prisma format
   npx prisma validate
   npx prisma generate
   npm run type-check
   npm run lint
   npm test
   npm run test:integration
   npm run build

Final output:
- Score before/after
- Changed files
- Tests added
- APIs added
- Remaining blockers
- Final go/no-go decision
```

---

## Target to move from NO-GO to GO

Minimum target before enterprise production:

```txt
Score >= 85/100
All P0 checks pass
All requiredForProduction checks pass
No known critical/high vulnerabilities
Tenant isolation tests pass
AI provenance tests pass
No hidden mock/fake/stub behavior
Backups and restore tested
Rollback tested
Monitoring and alerts active
Legal/business policies complete
```
