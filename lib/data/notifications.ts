/** In-memory notification store */

export type NotificationType =
  | 'grade_posted'
  | 'assignment_due'
  | 'assignment_graded'
  | 'message_received'
  | 'announcement'
  | 'risk_alert'
  | 'attendance_alert'
  | 'session_starting'
  | 'submission_received';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

// Ring buffer: max 5000 notifications in memory
const MAX_NOTIFICATIONS = 5000;

export const NOTIFICATIONS: Notification[] = [
  {
    id: 'notif-001', userId: '00000000-0000-0000-0000-000000000001',
    type: 'assignment_graded', title: 'Essay graded',
    body: 'Your Shakespeare essay received a score of 87/100.',
    link: '/gradebook', isRead: false, createdAt: '2026-04-28T10:00:00Z',
  },
  {
    id: 'notif-002', userId: '00000000-0000-0000-0000-000000000001',
    type: 'assignment_due', title: 'Lab report due tomorrow',
    body: 'Chemistry lab report is due April 29th at 11:59 PM.',
    link: '/courses/course-003', isRead: false, createdAt: '2026-04-28T08:00:00Z',
  },
  {
    id: 'notif-003', userId: '00000000-0000-0000-0000-000000000001',
    type: 'message_received', title: 'New message from Ms. Chen',
    body: 'Of course! The key is to find two numbers that multiply to ac…',
    link: '/messages/thread-001', isRead: true, createdAt: '2026-04-27T14:30:00Z',
  },
];

export function getNotificationsByUser(userId: string, unreadOnly = false): Notification[] {
  return NOTIFICATIONS
    .filter(n => n.userId === userId && (!unreadOnly || !n.isRead))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function markNotificationRead(id: string, userId: string): boolean {
  const n = NOTIFICATIONS.find(n => n.id === id && n.userId === userId);
  if (!n) return false;
  n.isRead = true;
  return true;
}

export function markAllRead(userId: string): void {
  NOTIFICATIONS.filter(n => n.userId === userId).forEach(n => { n.isRead = true; });
}

export function addNotification(notif: Omit<Notification, 'id' | 'createdAt'>): Notification {
  if (NOTIFICATIONS.length >= MAX_NOTIFICATIONS) NOTIFICATIONS.shift();
  const n: Notification = {
    ...notif, id: crypto.randomUUID(), createdAt: new Date().toISOString(),
  };
  NOTIFICATIONS.push(n);
  return n;
}

export function getUnreadNotificationCount(userId: string): number {
  return NOTIFICATIONS.filter(n => n.userId === userId && !n.isRead).length;
}
