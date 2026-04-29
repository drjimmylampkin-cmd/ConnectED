import { http, HttpResponse } from 'msw';
import { mockData, courseGrades } from '@/lib/data/generators';

interface TurnitinBody { assignmentId?: string }
interface EmailBody { to?: string; subject?: string }
interface SmsBody { to?: string }

export const handlers = [
  http.get('/api/oneroster/classes', () => {
    return HttpResponse.json({
      classes: mockData.courses.map(c => ({
        sourcedId: c.id,
        title: c.title,
        classCode: c.subject,
        classType: 'scheduled',
        periods: [c.period.toString()],
        subjects: [c.subject],
        school: { sourcedId: 'school-1', name: 'Lincoln Park High School' },
      })),
    });
  }),

  http.get('/api/oneroster/enrollments', () => {
    return HttpResponse.json({
      enrollments: mockData.students.slice(0, 10).flatMap(s =>
        mockData.courses.slice(0, 3).map(c => ({
          sourcedId: `enroll-${s.id}-${c.id}`,
          role: 'student',
          user: { sourcedId: s.id, givenName: s.firstName, familyName: s.lastName },
          class: { sourcedId: c.id, title: c.title },
          status: 'active',
        }))
      ),
    });
  }),

  http.get('/api/oneroster/users/:id', ({ params }) => {
    const student = mockData.students.find(s => s.id === params.id);
    if (!student) return HttpResponse.json({ error: 'Not found' }, { status: 404 });
    return HttpResponse.json({
      user: {
        sourcedId: student.id,
        givenName: student.firstName,
        familyName: student.lastName,
        email: student.email,
        role: 'student',
        grades: [student.grade],
      },
    });
  }),

  http.post('/api/lti/launch', () => {
    return HttpResponse.json({
      launch: {
        iss: 'https://lms.cps.edu',
        sub: mockData.currentStudent.id,
        aud: 'connected-lms',
        exp: Date.now() / 1000 + 3600,
        nonce: crypto.randomUUID(),
        context: { id: 'course-1', title: mockData.courses[0].title },
        roles: ['Learner'],
        platform: 'ConnectED LMS',
      },
    });
  }),

  http.post('/api/turnitin/check', async ({ request }) => {
    const body = await request.json() as TurnitinBody;
    return HttpResponse.json({
      submissionId: body?.assignmentId || 'sub-mock',
      similarityScore: Math.floor(Math.random() * 30) + 5,
      status: 'complete',
      reportUrl: 'https://turnitin.com/report/mock-123',
      sources: [
        { name: 'Wikipedia', percentage: 8 },
        { name: 'Academic Journal', percentage: 4 },
        { name: 'Student Paper Database', percentage: 3 },
      ],
    });
  }),

  http.post('/api/teams/meeting', () => {
    return HttpResponse.json({
      meetingId: 'teams-meet-' + crypto.randomUUID().slice(0, 8),
      joinUrl: 'https://teams.microsoft.com/l/meetup-join/mock-meeting-id',
      dialInUrl: 'tel:+1-312-555-0100',
      subject: 'ConnectED Live Session',
      organizer: mockData.currentTeacher.firstName + ' ' + mockData.currentTeacher.lastName,
    });
  }),

  http.post('/api/zoom/meeting', () => {
    return HttpResponse.json({
      meetingId: 98765432100,
      joinUrl: 'https://zoom.us/j/98765432100?pwd=mock-password',
      password: 'cps2026',
      hostKey: '123456',
      topic: 'ConnectED Live Session',
    });
  }),

  http.post('/api/notifications/email', async ({ request }) => {
    const body = await request.json() as EmailBody;
    return HttpResponse.json({
      provider: 'sendgrid',
      messageId: 'sg-mock-' + crypto.randomUUID().slice(0, 8),
      to: body?.to || 'test@cps.edu',
      subject: body?.subject || 'ConnectED Notification',
      status: 'sent',
    });
  }),

  http.post('/api/notifications/sms', async ({ request }) => {
    const body = await request.json() as SmsBody;
    return HttpResponse.json({
      provider: 'twilio',
      sid: 'SM' + crypto.randomUUID().replace(/-/g, '').slice(0, 32),
      to: body?.to || '+1312555xxxx',
      status: 'delivered',
    });
  }),

  http.get('/api/courses', () => {
    return HttpResponse.json({ courses: mockData.courses });
  }),

  http.get('/api/assignments', () => {
    return HttpResponse.json({ assignments: mockData.assignments });
  }),

  http.get('/api/grades', () => {
    return HttpResponse.json({ grades: courseGrades });
  }),

  http.get('/api/announcements', () => {
    return HttpResponse.json({ announcements: mockData.announcements });
  }),

  http.get('/api/sessions', () => {
    return HttpResponse.json({ sessions: mockData.liveSessions });
  }),

  http.get('/api/messages', () => {
    return HttpResponse.json({ threads: mockData.messageThreads });
  }),
];
