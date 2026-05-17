/**
 * Analytics event tracking — client and server.
 *
 * Server:  call track() inside Route Handlers / Server Actions
 * Client:  call trackClient() from components — fires a POST to /api/analytics/events
 *
 * Events follow the pattern:  domain.action
 *   page.view        content.complete    assignment.submit
 *   assignment.grade quiz.start          quiz.complete
 *   course.enroll    ai.tutor_message    user.login
 */

import { logger } from '@/lib/logger';

export interface AnalyticsEvent {
  event:      string;
  userId:     string;
  schoolId:   string;
  sessionId?: string;
  properties: Record<string, unknown>;
  occurredAt: string;
}

// ─── in-memory fallback (used when DB unavailable) ────────────────────────────

const EVENT_BUFFER: AnalyticsEvent[] = [];
const MAX_BUFFER = 1_000;

/**
 * Server-side event ingestion. Writes to the DB asynchronously.
 * Falls back to the in-memory buffer when the DB is unavailable.
 */
export function track(
  event: string,
  userId: string,
  schoolId: string,
  properties: Record<string, unknown> = {},
  sessionId?: string,
): void {
  const entry: AnalyticsEvent = {
    event,
    userId,
    schoolId,
    sessionId,
    properties,
    occurredAt: new Date().toISOString(),
  };

  logger.debug('analytics.track', { event, userId, schoolId });

  // Fire-and-forget DB write
  import('@/lib/db').then(({ db }) => {
    return db.analyticsEvent.create({
      data: {
        schoolId,
        userId,
        sessionId: sessionId ?? null,
        event,
        properties,
        occurredAt: new Date(entry.occurredAt),
      },
    });
  }).catch(() => {
    // DB unavailable — buffer in memory
    if (EVENT_BUFFER.length >= MAX_BUFFER) EVENT_BUFFER.shift();
    EVENT_BUFFER.push(entry);
  });
}


/** Query persisted analytics events from PostgreSQL. */
export async function getEvents(filters: {
  schoolId?: string;
  userId?: string;
  event?: string;
  since?: Date;
  limit?: number;
} = {}): Promise<AnalyticsEvent[]> {
  const { db } = await import('@/lib/db');
  const rows = await db.analyticsEvent.findMany({
    where: {
      ...(filters.schoolId ? { schoolId: filters.schoolId } : {}),
      ...(filters.userId ? { userId: filters.userId } : {}),
      ...(filters.event ? { event: filters.event } : {}),
      ...(filters.since ? { occurredAt: { gte: filters.since } } : {}),
    },
    orderBy: { occurredAt: 'desc' },
    take: Math.min(filters.limit ?? 1000, 5000),
  });

  return rows.map((row) => ({
    event: row.event,
    userId: row.userId,
    schoolId: row.schoolId,
    sessionId: row.sessionId ?? undefined,
    properties: row.properties as Record<string, unknown>,
    occurredAt: row.occurredAt.toISOString(),
  }));
}

/** Read buffered events (fallback only — prefer DB queries in production). */
export function getBufferedEvents(filters?: {
  schoolId?: string;
  userId?:   string;
  event?:    string;
  since?:    Date;
  limit?:    number;
}): AnalyticsEvent[] {
  let events = [...EVENT_BUFFER];
  if (filters?.schoolId) events = events.filter(e => e.schoolId === filters.schoolId);
  if (filters?.userId)   events = events.filter(e => e.userId   === filters.userId);
  if (filters?.event)    events = events.filter(e => e.event    === filters.event);
  if (filters?.since)    events = events.filter(e => new Date(e.occurredAt) >= filters.since!);
  return events.slice(-(filters?.limit ?? 1000));
}

/**
 * Client-side helper — sends a POST to /api/analytics/events.
 * Fire-and-forget; errors are silently swallowed to avoid UX disruption.
 */
export function trackClient(
  event: string,
  properties: Record<string, unknown> = {},
): void {
  if (typeof window === 'undefined') return;
  void fetch('/api/analytics/events', {
    method:    'POST',
    headers:   { 'Content-Type': 'application/json' },
    body:      JSON.stringify({ event, properties }),
    keepalive: true,
  }).catch(() => {/* swallow */});
}
