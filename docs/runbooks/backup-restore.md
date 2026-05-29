# Runbook: Backup and Restore

## Owner
Platform engineering. Database backups are operationally critical; the on-call must know how to invoke a restore even at 3 a.m.

## Severity levels
- **Routine** — nightly automated backup verification.
- **SEV-2** — backup job failed; investigate within one business day.
- **SEV-1** — restore needed (data corruption, tenant data loss, accidental delete).

## Detection signals
- Backup job error in the database provider's console.
- Missing backup for the most recent expected window.
- Tenant report of missing or corrupted records.
- Audit log shows an unexpected `DELETE` pattern against a critical table.

## Backup verification (routine)
1. Confirm the latest backup timestamp in the database provider's console is within the expected retention window (default: nightly).
2. Confirm `pg_dump` output is non-empty (>0 bytes).
3. Quarterly: perform a test restore into a sandbox environment and run `npx prisma validate` plus a smoke test against the restored snapshot.

## Restore steps
1. Open a SEV-1 incident channel.
2. Identify the target restore point. Confirm with the requester that data loss between that point and "now" is acceptable.
3. Provision a fresh database instance from the backup. Do NOT overwrite production until the restore has been validated.
4. Run `npx prisma migrate deploy` against the restored DB to ensure schema parity.
5. Point a non-production application instance at the restored DB and verify:
   - `/api/system/health/deep` returns 200.
   - Affected tenant data appears as expected.
   - A read for a known affected record returns the pre-incident value.
6. Cut traffic over only after sign-off from the data owner.

## Verification steps
- All steps in "Restore steps" complete without error.
- Customer confirms the restored data matches expectations.
- Audit trail (AuditLog table) is preserved from the original up to the restore point.

## Escalation path
Same as `docs/runbooks/incident-response.md`. Restores require head-of-engineering and data-owner sign-off before traffic is cut over.

## Post-incident follow-up
- File the action items that caused the data loss.
- If the restore window exceeded the team's stated RTO/RPO, document the gap and prioritize closing it.
- Update this runbook with anything that surprised the on-call during the restore.
