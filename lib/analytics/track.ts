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

export interface AnalyticsEvent {
  event:      string;
  userId:     string;
  schoolId:   string;
  sessionId?: string;
  properties: Record<string, unknown>;
  occurredAt: string;
}

// ─── in-memory buffer (until a real pipeline / ClickHouse is wired) ──────────

const EVENT_BUFFER: AnalyticsEvent[] = [];
const MAX_BUFFER = 10_000;

/**
 * Server-side event ingestion.
 * In production, replace the buffer push with a BullMQ job or direct Prisma insert.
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

  if (EVENT_BUFFER.length >= MAX_BUFFER) EVENT_BUFFER.shift(); // rolling window
  EVENT_BUFFER.push(entry);

  // TODO: replace with:
  // await db.analyticsEvent.create({ data: entry });
  // or:  await analyticsQueue.add('track', entry);

  if (process.env.NODE_ENV === 'development') {
    console.debug('[analytics]', event, properties);
  }
}

/** Read buffered events — for the admin analytics dashboard. */
export function getEvents(filters?: {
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
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ event, properties }),
    keepalive: true,
  }).catch(() => {/* swallow */});
}
