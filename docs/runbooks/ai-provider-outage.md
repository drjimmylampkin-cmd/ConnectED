# Runbook: AI Provider Outage

## Owner
Platform on-call. Customer-facing AI features (`/api/ai/tutor`, `/api/ai/essay`, `/api/ai/risk-summary`, `/api/ai/parent-communication`, `/api/ai/agents/run`) are affected.

## Severity levels
- **SEV-3** — primary provider degraded; the fallback provider is succeeding (look for `AIRun.provenance.degraded === true`).
- **SEV-2** — both providers failing intermittently; AI features return 5xx for a subset of requests.
- **SEV-1** — both providers fully unavailable; all AI routes return 503 via `AIProviderUnavailableError`.

## Detection signals
- Error rate from any `/api/ai/*` route spikes.
- `AIRun.status = 'failed'` count rises in the last 5 minutes.
- `AIRun.provenance.degraded = true` count rises (primary provider unhealthy).
- `requireProviderProvenance` errors in the logger.
- Customer reports tutor or essay feedback not returning.

## Immediate triage steps
1. Identify which provider is failing. Anthropic and OpenAI both have status pages — check them.
2. Confirm `ANTHROPIC_API_KEY` and `OPENAI_API_KEY` are present in the environment. A missing key produces an `AIProviderUnavailableError` before the network call.
3. Query the AIRun table for the failure pattern:
   ```sql
   SELECT provider, COUNT(*) FROM ai_runs
   WHERE status = 'failed' AND completed_at > now() - interval '15 minutes'
   GROUP BY provider;
   ```
4. Confirm the `degraded` flag in `AIRun.provenance` to know whether the fallback chain is firing.

## Mitigation steps
- **Primary provider degraded:** no action — the system fails over to the secondary automatically. Monitor `degraded` rate; if persistent for more than a day, file a ticket to swap the primary and secondary order in `lib/ai/provider.ts`.
- **Both providers degraded:** reduce blast radius by temporarily increasing per-user rate limits on AI routes or surfacing a "AI temporarily unavailable" banner in the UI. Do not silently substitute mock content — production routes must NEVER serve mock AI responses (`assertNoProductionDemoAI()` enforces this).
- **API key rotation:** if a key is rotated mid-incident, the new key must be deployed via env var update; no in-product hot-reload.
- **Cost spike:** the AIRun `tokenUsage` field aggregates per-request usage. If a runaway prompt is suspected, identify the offending mode/route and rate-limit it.

## Verification steps
- `AIRun.status = 'succeeded'` rate returns to baseline for each provider.
- A canary tutor request from a test tenant completes in under 10 seconds.
- `AIRun.provenance.degraded` is `false` for the primary provider once the upstream incident is closed.

## Escalation path
Same as `docs/runbooks/incident-response.md`. AI provider outages affecting multiple tenants are at least SEV-2.

## Post-incident follow-up
- File a regression test that simulates a primary-provider failure and confirms the fallback chain still produces valid output.
- If both providers fail simultaneously, evaluate adding a third provider or a circuit-breaker.
- Update this runbook with anything that surprised the on-call.
