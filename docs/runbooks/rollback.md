# Runbook: Rollback

## Owner
On-call engineer who initiated or owns the failing deploy.

## Severity levels
Rollback is always a SEV-2 or SEV-1 action because it implies a customer-visible regression. Treat it accordingly: open an incident channel before starting.

## Detection signals
- Error rate spike correlated with a recent deploy.
- Failed health probe at `/api/system/health/deep` immediately after a release.
- Tenant report citing a regression in functionality that worked yesterday.
- Worker queue stalling with errors that did not exist on the prior commit.

## Immediate triage steps
1. Identify the previous known-good release SHA (`git log --oneline` on the deploy branch).
2. Decide between **code-only rollback** (revert the deploy artifact / container tag) and **schema rollback** (requires a forward migration that undoes the change).
3. NEVER drop columns or tables to rollback. If a migration added data, schedule a forward fix; only revert the application code.

## Rollback steps
- **Code-only rollback:** re-deploy the previous container tag. Verify health, then announce the rollback to the incident channel.
- **Code + worker rollback:** stop the new worker, redeploy old worker image, wait for queue drain, then redeploy old API image.
- **Config rollback:** revert env var values in the deployment configuration; restart pods that read the value at boot.

## Verification steps
- `/api/system/health/deep` returns 200.
- The originally failing flow now reproduces successfully end to end.
- No new errors in the logger compared to baseline.
- The customer-facing report is acknowledged as resolved.

## Escalation path
Same as `docs/runbooks/incident-response.md`. Notify the head of engineering for any rollback that exceeds 30 minutes.

## Post-incident follow-up
- File a regression test that captures the failed scenario.
- Open a follow-up PR with the corrected version of the rolled-back change.
- Add the rollback root cause to the deploy checklist so it's caught at code-review time next round.
