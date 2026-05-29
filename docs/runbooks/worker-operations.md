# Runbook: Worker Operations

## Owner
Platform engineering. Workers process intelligence jobs, webhook deliveries, and AI grading; an outage of either queue impacts customer-visible workflows.

## Severity levels
- **SEV-3** — single job repeatedly failing on retry exhaustion.
- **SEV-2** — queue depth growing without drain; new jobs are being enqueued but not processed.
- **SEV-1** — worker container is crashlooping or no worker is connected to Redis.

## Detection signals
- BullMQ queue depth in the observability tool exceeds the alert threshold.
- `intelligence job failed` or `webhook job failed` log lines spike.
- `/api/system/health/deep` returns `redis.ok === false`.
- Customer reports stale dashboards or undelivered webhook events.

## Immediate triage steps
1. Confirm Redis is healthy via `/api/system/health/deep`.
2. Check worker pod / process status. Is the worker running? Has the image been deployed at the same commit as the API?
3. Inspect recent failed jobs in the BullMQ dashboard. Note the error message; most failures are tenant- or input-specific.
4. Identify queue: `intelligence`, `webhooks`, `grading`. The intelligence queue covers `business-intelligence`, `academic-intelligence`, `student-risk`, `agent-run`, `intervention-recommendations`, `standards-mastery` (see `lib/jobs/intelligence-queue.ts`).

## Mitigation steps
- **Single job fails repeatedly:** examine the input. If it's a malformed tenant input, move the job to the dead-letter set and file a ticket. If it's a deterministic engine bug, file a SEV-3 and add a regression test.
- **Queue not draining:** increase worker concurrency via `INTELLIGENCE_WORKER_CONCURRENCY` and redeploy the worker, or temporarily pause non-critical enqueuers.
- **Worker crashlooping:** roll back the worker image to the last known good (see `docs/runbooks/rollback.md`).
- **Redis outage:** see `docs/runbooks/incident-response.md`; the worker cannot recover until Redis is reachable.

## Verification steps
- BullMQ queue depths trending toward zero.
- New jobs complete within the expected SLA.
- `/api/system/health/deep` returns 200.
- No new `worker failed` log lines for 15 consecutive minutes.

## Escalation path
Same as `docs/runbooks/incident-response.md`. A queue stall that affects multiple tenants is at least a SEV-2.

## Post-incident follow-up
- File regression tests for any deterministic engine that crashed on real input.
- If a job class (e.g. `agent-run`) has no retry budget remaining and the failure is a transient provider issue, consider increasing `attempts` on the queue's `defaultJobOptions`.
