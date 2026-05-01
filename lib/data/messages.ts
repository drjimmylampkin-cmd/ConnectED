/** In-memory message store — thread-based messaging */

export interface MessageThread {
  id: string;
  subject: string;
  participantIds: string[];
  courseId: string | null;
  createdAt: string;
  updatedAt: string;
  isAnnouncement: boolean;
  lastMessageAt: string;
}

export interface Message {
  id: string;
  threadId: string;
  senderId: string;
  senderName: string;
  body: string;
  readBy: string[];    // user IDs who have read it
  createdAt: string;
}

export const THREADS: MessageThread[] = [
  {
    id: 'thread-001', subject: 'Algebra II - Help with factoring',
    participantIds: ['00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002'],
    courseId: 'course-001', isAnnouncement: false,
    createdAt: '2026-04-27T14:00:00Z', updatedAt: '2026-04-27T14:30:00Z',
    lastMessageAt: '2026-04-27T14:30:00Z',
  },
  {
    id: 'thread-002', subject: 'Midterm Exam Reminder',
    participantIds: [], courseId: 'course-001', isAnnouncement: true,
    createdAt: '2026-04-26T09:00:00Z', updatedAt: '2026-04-26T09:00:00Z',
    lastMessageAt: '2026-04-26T09:00:00Z',
  },
];

export const MESSAGES: Message[] = [
  {
    id: 'msg-001', threadId: 'thread-001',
    senderId: '00000000-0000-0000-0000-000000000001', senderName: 'Jordan Williams',
    body: 'Ms. Chen, I am having trouble understanding how to factor trinomials. Can you help?',
    readBy: ['00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002'],
    createdAt: '2026-04-27T14:00:00Z',
  },
  {
    id: 'msg-002', threadId: 'thread-001',
    senderId: '00000000-0000-0000-0000-000000000002', senderName: 'Maria Chen',
    body: 'Of course! The key is to find two numbers that multiply to ac and add to b. Let\'s meet during office hours.',
    readBy: ['00000000-0000-0000-0000-000000000002'],
    createdAt: '2026-04-27T14:30:00Z',
  },
  {
    id: 'msg-003', threadId: 'thread-002',
    senderId: '00000000-0000-0000-0000-000000000002', senderName: 'Maria Chen',
    body: 'Reminder: The midterm exam is on May 5th. It will cover chapters 1-5. Please review your notes.',
    readBy: ['00000000-0000-0000-0000-000000000002'],
    createdAt: '2026-04-26T09:00:00Z',
  },
];

export function getThreadsByUser(userId: string): MessageThread[] {
  return THREADS.filter(t => t.isAnnouncement || t.participantIds.includes(userId));
}

export function getMessagesByThread(threadId: string): Message[] {
  return MESSAGES.filter(m => m.threadId === threadId).sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}

export function getUnreadCount(userId: string): number {
  const threads = getThreadsByUser(userId);
  return MESSAGES.filter(
    m => threads.some(t => t.id === m.threadId) && !m.readBy.includes(userId),
  ).length;
}
