/** In-memory announcements store */

export type AnnouncementType = 'GENERAL' | 'ASSIGNMENT' | 'EXAM' | 'EVENT' | 'URGENT';

export interface Announcement {
  id: string;
  courseId: string | null;   // null = school-wide
  schoolId: string;
  authorId: string;
  authorName: string;
  type: AnnouncementType;
  title: string;
  body: string;
  isPublished: boolean;
  isPinned: boolean;
  publishAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-001', courseId: 'course-001',
    schoolId: '00000000-0000-0000-0000-000000000099',
    authorId: '00000000-0000-0000-0000-000000000002', authorName: 'Maria Chen',
    type: 'EXAM', title: 'Midterm Exam — May 5th',
    body: 'The Algebra II midterm exam will cover chapters 1-5. Bring a calculator. No notes allowed.',
    isPublished: true, isPinned: true,
    publishAt: '2026-04-26T09:00:00Z', expiresAt: '2026-05-06T00:00:00Z',
    createdAt: '2026-04-26T09:00:00Z', updatedAt: '2026-04-26T09:00:00Z',
  },
  {
    id: 'ann-002', courseId: null,
    schoolId: '00000000-0000-0000-0000-000000000099',
    authorId: '00000000-0000-0000-0000-000000000003', authorName: 'David Okafor',
    type: 'EVENT', title: 'Spring Open House — April 30th',
    body: 'Parents and guardians are invited to the Spring Open House. Meet your child\'s teachers from 6-8 PM.',
    isPublished: true, isPinned: false,
    publishAt: '2026-04-25T08:00:00Z', expiresAt: '2026-05-01T00:00:00Z',
    createdAt: '2026-04-25T08:00:00Z', updatedAt: '2026-04-25T08:00:00Z',
  },
  {
    id: 'ann-003', courseId: 'course-001',
    schoolId: '00000000-0000-0000-0000-000000000099',
    authorId: '00000000-0000-0000-0000-000000000002', authorName: 'Maria Chen',
    type: 'ASSIGNMENT', title: 'Problem Set 5 Posted',
    body: 'Problem Set 5 on quadratic equations is now available. Due Friday by midnight.',
    isPublished: true, isPinned: false,
    publishAt: '2026-04-28T10:00:00Z', expiresAt: null,
    createdAt: '2026-04-28T10:00:00Z', updatedAt: '2026-04-28T10:00:00Z',
  },
];

export function getAnnouncementsBySchool(schoolId: string, courseId?: string): Announcement[] {
  return ANNOUNCEMENTS.filter(
    a => a.schoolId === schoolId && a.isPublished &&
      (courseId ? (a.courseId === courseId || a.courseId === null) : true),
  ).sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}
