# Runbook: Incident Response

## Owner
Platform on-call (rotating). Escalation: head of engineering.

## Severity levels
- **SEV-1** — production outage, data corruption, security breach, tenant data exposure.
- **SEV-2** — major feature degraded (AI tutor, gradebook, attendance) for one or more tenants.
- **SEV-3** — single tenant impacted, non-critical feature degraded, elevated error rate.
- **SEV-4** — cosmetic, no user impact, can wait for the next business day.

## Detection signals
- 5xx error rate from `GET /api/system/health/deep` (or external uptime probe).
- Logger error volume above baseline (alert threshold in observability tool).
- Worker queue depth growing without drain (BullMQ dashboards).
- Customer report via support channel.
- AI provider error rate above 25% in the last 5 minutes (`AIRun.status = 'failed'`).

## Immediate triage steps
1. Acknowledge the alert. Open an incident channel and post the initial assessment.
2. Identify blast radius: one tenant, one route, one feature, or platform-wide.
3. Check `/api/system/health/deep` for database + Redis status.
4. Check recent deploys in git history — most incidents are deploy-correlated.
5. If a recent deploy is suspected, follow the rollback runbook before further debugging.

## Rollback / mitigation steps
- Code regression → see `docs/runbooks/rollback.md`.
- Database performance → check `pg_stat_activity`, kill long-running queries, fail over read replicas if available.
- Redis outage → workers degrade gracefully because `getIntelligenceQueue()` falls back to a mock when `REDIS_URL` is unset, but in production an outage means jobs are not enqueued. Restore Redis first.
- AI provider outage → see `docs/runbooks/ai-provider-outage.md`.

## Verification steps
- `/api/system/health/deep` returns 200 with `database.ok && redis.ok`.
- Error rate in observability tool returns to baseline.
- Customer-reported flow reproduces successfully end to end.
- Worker queue depth is draining.

## Escalation path
1. Primary on-call (15 min response SLA).
2. Secondary on-call (if no ack in 15 min).
3. Head of engineering (SEV-1 immediately; SEV-2 within 1 hour; SEV-3 if not contained in 4 hours).
4. CTO and security lead for any suspected breach.

## Post-incident follow-up
- Incident review within 5 business days.
- Required artifacts: timeline, customer impact summary, root cause, action items with owners and dates.
- File regression tests and observability gaps as P0 follow-ups; do not close the incident until those issues exist in the tracker.
