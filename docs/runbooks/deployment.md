# Runbook: Deployment

## Owner
Platform engineering.

## Severity levels
- **Routine** — fast-forward main, no schema change, no env var change.
- **Migration** — Prisma migration shipped; requires DB backup verification first.
- **Major** — env var, RBAC, or worker contract change; requires staging soak.

## Detection signals
- PR merged to `main` with a deploy label.
- CI pipeline reports green type-check, lint, tests, build.

## Immediate pre-flight checks
1. Confirm CI is green for the merge commit on the deploy branch.
2. Confirm `npx prisma validate` passed in CI.
3. Confirm the readiness registry at `/api/system/production-readiness` does not regress against the previous deploy (compare `summary.score`).
4. Inspect the diff for: schema changes, new env vars, new external dependencies, RBAC changes. Each requires the corresponding section below.

## Deployment steps
1. **Schema changes:** run `npx prisma migrate deploy` in staging, verify, then production. Migrations must be additive when possible. Never drop a column without a two-step migration (deprecate → drop in a follow-up release).
2. **Env vars:** add the new variable to the deployment environment BEFORE the code that reads it is released. Use `process.env.X` guards so old pods stay healthy through the rollout.
3. **Build & ship:** `npm run build`, build container, push, roll out incrementally (canary → 25% → 100%).
4. **Worker deploy:** stop old worker only after new worker has been observed processing at least one job successfully.
5. **Post-deploy:** verify `/api/system/health/deep` and a known smoke test path (e.g. `GET /api/courses` for a real tenant).

## Verification steps
- `/api/system/health/deep` returns 200.
- `summary.score` from `/api/system/production-readiness` is >= the pre-deploy snapshot.
- BullMQ queue depths trending normal.
- No spike in `AIRun.status = 'failed'`.
- Smoke checklist (login as student/teacher/admin demo accounts in staging) passes.

## Escalation path
Same as `docs/runbooks/incident-response.md`. A failed deploy is at minimum a SEV-3 until contained.

## Post-incident follow-up
If a rollback was needed, file an action item to add a regression test that would have caught the bug before the deploy.
