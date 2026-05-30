/**
 * SIEM audit-event forwarder.
 *
 * When AUDIT_SIEM_WEBHOOK_URL is set, every audit log entry is forwarded
 * to that endpoint via an authenticated HTTP POST. Forwarding is
 * fire-and-forget — a network failure never blocks the write path.
 *
 * Supported env vars:
 *   AUDIT_SIEM_WEBHOOK_URL  — POST target (required to enable shipping)
 *   AUDIT_SIEM_SECRET       — bearer token sent in Authorization header
 *
 * The payload shape matches common SIEM ingestors (Splunk HEC,
 * Datadog Logs API, and generic webhook endpoints):
 *   { _source, _ts, schoolId, actorId, resource, action, ... }
 */

import { logger } from '@/lib/logger';

export async function shipAuditEvent(entry: Record<string, unknown>): Promise<void> {
  const url = process.env.AUDIT_SIEM_WEBHOOK_URL;
  if (!url) return;

  const secret = process.env.AUDIT_SIEM_SECRET;

  try {
    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(secret ? { Authorization: `Bearer ${secret}` } : {}),
      },
      body: JSON.stringify({
        ...entry,
        _source: 'connected-lms',
        _ts: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(5_000),
    });
  } catch (err) {
    logger.warn('SIEM audit event forwarding failed', {
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
