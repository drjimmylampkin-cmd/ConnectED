/** In-memory live session store */

export type SessionStatus = 'scheduled' | 'active' | 'ended';
export type SessionPlatform = 'teams' | 'zoom' | 'meet' | 'native';

export interface LiveSession {
  id: string;
  courseId: string;
  teacherId: string;
  title: string;
  description: string | null;
  platform: SessionPlatform;
  meetingUrl: string | null;
  meetingId: string | null;
  status: SessionStatus;
  startTime: string;
  endTime: string | null;
  duration: number | null;      // minutes
  participantCount: number;
  maxParticipants: number | null;
  recordingUrl: string | null;
  transcriptEnabled: boolean;
  captionsEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export const LIVE_SESSIONS: LiveSession[] = [
  {
    id: 'session-001', courseId: 'course-001', teacherId: '00000000-0000-0000-0000-000000000002',
    title: 'Algebra II — Quadratic Functions Review', description: 'Live review session before midterm.',
    platform: 'teams', meetingUrl: 'https://teams.microsoft.com/l/meetup-join/mock-001',
    meetingId: 'teams-001', status: 'active',
    startTime: new Date(Date.now() - 20 * 60000).toISOString(), endTime: null, duration: 60,
    participantCount: 18, maxParticipants: 30, recordingUrl: null,
    transcriptEnabled: true, captionsEnabled: true,
    createdAt: '2026-04-28T09:00:00Z', updatedAt: new Date().toISOString(),
  },
  {
    id: 'session-002', courseId: 'course-002', teacherId: '00000000-0000-0000-0000-000000000002',
    title: 'AP English — Essay Workshop', description: 'Workshop on persuasive essay structure.',
    platform: 'zoom', meetingUrl: 'https://zoom.us/j/98765432100',
    meetingId: '98765432100', status: 'scheduled',
    startTime: new Date(Date.now() + 2 * 3600000).toISOString(), endTime: null, duration: 50,
    participantCount: 0, maxParticipants: 25, recordingUrl: null,
    transcriptEnabled: true, captionsEnabled: true,
    createdAt: '2026-04-28T10:00:00Z', updatedAt: '2026-04-28T10:00:00Z',
  },
  {
    id: 'session-003', courseId: 'course-001', teacherId: '00000000-0000-0000-0000-000000000002',
    title: 'Algebra II — Factoring Practice', description: null,
    platform: 'teams', meetingUrl: 'https://teams.microsoft.com/l/meetup-join/mock-003',
    meetingId: 'teams-003', status: 'ended',
    startTime: '2026-04-27T09:00:00Z', endTime: '2026-04-27T09:55:00Z', duration: 55,
    participantCount: 22, maxParticipants: 30,
    recordingUrl: 'https://stream.cps.edu/recordings/session-003',
    transcriptEnabled: true, captionsEnabled: true,
    createdAt: '2026-04-27T08:00:00Z', updatedAt: '2026-04-27T10:00:00Z',
  },
];

export function getSessionsByCourse(courseId: string): LiveSession[] {
  return LIVE_SESSIONS.filter(s => s.courseId === courseId);
}

export function getSessionsByTeacher(teacherId: string): LiveSession[] {
  return LIVE_SESSIONS.filter(s => s.teacherId === teacherId);
}

export function getActiveSession(courseId: string): LiveSession | null {
  return LIVE_SESSIONS.find(s => s.courseId === courseId && s.status === 'active') ?? null;
}
