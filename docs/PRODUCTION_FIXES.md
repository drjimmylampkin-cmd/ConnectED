# Production Fixes Implemented

This document maps the production-readiness gaps to the code-level fixes in this branch.

## 1. Demo/mock behavior

Implemented:

- `lib/demo/guard.ts` centralizes demo-route gating.
- `app/api/mock-ai/route.ts` now uses the shared guard and fails closed in production unless `DEMO_MODE_BREAK_GLASS=true`.
- ASL demo media no longer points at placeholder external URLs.
- `tests/demo/guard.test.ts` and `tests/env/production-gates.test.ts` pin the behavior.

Remaining:

- Fully remove demo routes from production bundles if deployment policy requires zero demo code in artifacts.

## 2. Tenant isolation and RBAC hardening

Implemented:

- `lib/domain/tenant-integrity.ts` verifies high-risk foreign keys against the active school context before generic domain creates/updates.
- `lib/domain/service.ts` calls `assertDomainWriteWithinTenant()` on create and update paths.
- `tests/domain/tenant-integrity-static.test.ts` blocks regression on the generic domain service.

Remaining:

- Add integration tests against a real test database for every domain resource and relationship.

## 3. AI governance and provenance

Implemented:

- `lib/ai/policy.ts` adds role-aware access policy for tutor, study plan, essay feedback, risk summary, and grade-suggestion modes.
- Student-facing and high-impact AI routes call `assertAIPolicy()` before provider calls.
- Essay feedback redacts obvious sensitive strings before prompt construction.
- Tutor, essay, and risk-summary responses now surface `degraded` fallback state.
- AI run provenance includes policy metadata for human-review modes.
- `tests/ai/policy.test.ts` and `tests/api/ai-policy-provenance.test.ts` pin the contract.

Remaining:

- Add district-configurable AI policies and a reviewer workflow UI for high-impact outputs.

## 4. SIS / OneRoster integration

Implemented:

- `lib/integrations/oneroster.ts` now syncs and normalizes academic sessions, classes, users, and enrollments into a stable preview shape.
- `tests/integrations/oneroster-static.test.ts` pins the adapter contract.

Remaining:

- Persist normalized preview records into a reconciliation workflow with dedupe, conflict review, and transactional import.

## 5. Environment and deployment gates

Implemented:

- `lib/env.ts` blocks production demo mode, requires Redis in production, and requires HTTPS production app URLs.
- `.env.example` documents required production toggles and provider settings.
- `package.json` adds `security:audit` and `ci:production` scripts.
- `.github/workflows/ci.yml` adds a dedicated security audit job and includes `codex/**` branches.

Remaining:

- Add license/SBOM scanning and deploy-provider-specific approval gates.

## 6. Privacy / compliance controls

Implemented:

- `lib/privacy/data-classification.ts` classifies restricted records, highly restricted records, and credential secrets.
- `tests/privacy/data-classification.test.ts` verifies default classifications and export-role checks.

Remaining:

- Wire classifications into export APIs, retention jobs, and administrator UI.

## 7. Documentation

Implemented:

- `README.md` documents production verification, demo controls, AI governance, and tenant-integrity behavior.
- Existing runbooks remain the operational source of truth under `docs/runbooks/`.

Remaining:

- Add deployment-specific infrastructure diagrams and provider-specific restore drills.

## Important limitation

JWT remains HS256 in this branch. Environment documentation reserves `JWT_KEY_ID` for a future asymmetric-key rollout, but RS256/ES256 signing was not implemented here. Before district-wide production, add asymmetric JWT signing with managed key rotation or a KMS-backed signing service.
