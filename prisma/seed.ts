/**
 * Development / demo seed — populates the database with demo accounts and
 * Chicago Public Schools sample data.
 *
 * Run with:   npm run db:seed  (only in development or with DEMO_MODE=true)
 *
 * For production, run:  npx tsx prisma/seed.prod.ts
 *
 * Idempotent: uses upsert everywhere so it is safe to re-run on an existing DB.
 */

if (process.env.NODE_ENV === 'production' && process.env.DEMO_MODE !== 'true') {
  console.error('❌  Refusing to run dev seed in production. Use prisma/seed.prod.ts instead.');
  process.exit(1);
}

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { PrismaClient, EnrollmentStatus, AssignmentType, ContentType } =
  require('@prisma/client') as typeof import('@prisma/client');

const db = new PrismaClient();

// ─── IDs (stable so seed is idempotent) ──────────────────────────────────────

const IDS = {
  school:      '00000000-0000-0000-0000-000000000099',
  term:        '00000000-0000-0000-0000-000000000088',
  deptMath:    '00000000-0000-0000-0000-000000000010',
  deptELA:     '00000000-0000-0000-0000-000000000011',
  deptSci:     '00000000-0000-0000-0000-000000000012',
  users: {
    student:   '00000000-0000-0000-0000-000000000001',
    teacher:   '00000000-0000-0000-0000-000000000002',
    admin:     '00000000-0000-0000-0000-000000000003',
    parent:    '00000000-0000-0000-0000-000000000004',
    student2:  '00000000-0000-0000-0000-000000000005',
    teacher2:  '00000000-0000-0000-0000-000000000006',
  },
  roles: {
    student:   '00000000-0000-0000-0000-000000000021',
    teacher:   '00000000-0000-0000-0000-000000000022',
    admin:     '00000000-0000-0000-0000-000000000023',
    parent:    '00000000-0000-0000-0000-000000000024',
    counselor: '00000000-0000-0000-0000-000000000025',
  },
  courses: {
    algebra:   '00000000-0000-0000-0000-000000000031',
    english:   '00000000-0000-0000-0000-000000000032',
    biology:   '00000000-0000-0000-0000-000000000033',
  },
};

// Placeholder bcrypt hash for password "demo" — rounds=12
// In production bcrypt.hash('demo', 12) generates this
const DEMO_HASH = '$2b$12$K8GxRm5KGbXkjhNz1Pj5/.xFZkQz6T3Rw8YGvN8QW2Hm0gCjLxTa6';

async function main() {
  console.log('🌱  Seeding ConnectED demo database…');

  // ── School ──────────────────────────────────────────────────────────────────
  await db.school.upsert({
    where:  { id: IDS.school },
    create: {
      id: IDS.school, slug: 'lincoln-hs', name: 'Abraham Lincoln High School',
      district: 'Chicago Public Schools', address: '2300 S Millard Ave, Chicago, IL 60623',
      phone: '(773) 534-1660', timezone: 'America/Chicago',
    },
    update: {},
  });

  // ── Academic term ────────────────────────────────────────────────────────────
  await db.academicTerm.upsert({
    where:  { id: IDS.term },
    create: {
      id: IDS.term, schoolId: IDS.school, name: 'Fall 2025–26', code: 'F25',
      startDate: new Date('2025-08-25'), endDate: new Date('2026-01-17'), isCurrent: true,
    },
    update: { isCurrent: true },
  });

  // ── Departments ──────────────────────────────────────────────────────────────
  await db.department.upsert({
    where:  { id: IDS.deptMath },
    create: { id: IDS.deptMath, schoolId: IDS.school, name: 'Mathematics', code: 'MATH' },
    update: {},
  });
  await db.department.upsert({
    where:  { id: IDS.deptELA },
    create: { id: IDS.deptELA, schoolId: IDS.school, name: 'English Language Arts', code: 'ELA' },
    update: {},
  });
  await db.department.upsert({
    where:  { id: IDS.deptSci },
    create: { id: IDS.deptSci, schoolId: IDS.school, name: 'Science', code: 'SCI' },
    update: {},
  });

  // ── Roles ────────────────────────────────────────────────────────────────────
  const roleDefs = [
    { id: IDS.roles.student,   name: 'student',      displayName: 'Student',         isSystem: true },
    { id: IDS.roles.teacher,   name: 'teacher',      displayName: 'Teacher',         isSystem: true },
    { id: IDS.roles.admin,     name: 'school_admin', displayName: 'School Admin',    isSystem: true },
    { id: IDS.roles.parent,    name: 'parent',       displayName: 'Parent/Guardian', isSystem: true },
    { id: IDS.roles.counselor, name: 'counselor',    displayName: 'Counselor',       isSystem: true },
  ];

  for (const role of roleDefs) {
    await db.role.upsert({
      where:  { id: role.id },
      create: { ...role, schoolId: IDS.school },
      update: {},
    });
  }

  // ── Users ────────────────────────────────────────────────────────────────────
  const users = [
    { id: IDS.users.student,  email: 'student@cps.edu',  firstName: 'Jordan',  lastName: 'Williams',  roleId: IDS.roles.student },
    { id: IDS.users.student2, email: 'student2@cps.edu', firstName: 'Amara',   lastName: 'Johnson',   roleId: IDS.roles.student },
    { id: IDS.users.teacher,  email: 'teacher@cps.edu',  firstName: 'Maria',   lastName: 'Chen',      roleId: IDS.roles.teacher },
    { id: IDS.users.teacher2, email: 'teacher2@cps.edu', firstName: 'Michael', lastName: 'Torres',    roleId: IDS.roles.teacher },
    { id: IDS.users.admin,    email: 'admin@cps.edu',    firstName: 'David',   lastName: 'Okafor',    roleId: IDS.roles.admin   },
    { id: IDS.users.parent,   email: 'parent@cps.edu',   firstName: 'Sandra',  lastName: 'Williams',  roleId: IDS.roles.parent  },
  ];

  for (const u of users) {
    await db.user.upsert({
      where:  { id: u.id },
      create: {
        id: u.id, email: u.email, emailVerified: true, passwordHash: DEMO_HASH,
        firstName: u.firstName, lastName: u.lastName, isActive: true,
      },
      update: {},
    });

    await db.schoolUser.upsert({
      where:  { schoolId_userId: { schoolId: IDS.school, userId: u.id } },
      create: { schoolId: IDS.school, userId: u.id, isActive: true },
      update: {},
    });

    await db.userRole.upsert({
      where:  { userId_roleId_schoolId: { userId: u.id, roleId: u.roleId, schoolId: IDS.school } },
      create: { userId: u.id, roleId: u.roleId, schoolId: IDS.school },
      update: {},
    });
  }

  // ── Student profiles ─────────────────────────────────────────────────────────
  await db.studentProfile.upsert({
    where:  { userId: IDS.users.student },
    create: { userId: IDS.users.student, gradeLevel: 11, graduationYear: 2027 },
    update: {},
  });
  await db.studentProfile.upsert({
    where:  { userId: IDS.users.student2 },
    create: { userId: IDS.users.student2, gradeLevel: 10, graduationYear: 2028 },
    update: {},
  });

  // ── Teacher profiles ─────────────────────────────────────────────────────────
  await db.teacherProfile.upsert({
    where:  { userId: IDS.users.teacher },
    create: { userId: IDS.users.teacher, specialties: ['Algebra', 'Pre-Calculus', 'Statistics'] },
    update: {},
  });
  await db.teacherProfile.upsert({
    where:  { userId: IDS.users.teacher2 },
    create: { userId: IDS.users.teacher2, specialties: ['AP English', 'Creative Writing'] },
    update: {},
  });

  // ── Parent-student link ──────────────────────────────────────────────────────
  await db.studentParentMap.upsert({
    where:  { studentId_parentId: { studentId: IDS.users.student, parentId: IDS.users.parent } },
    create: { studentId: IDS.users.student, parentId: IDS.users.parent, isPrimary: true },
    update: {},
  });

  // ── Courses ──────────────────────────────────────────────────────────────────
  const courses = [
    {
      id: IDS.courses.algebra, schoolId: IDS.school, termId: IDS.term,
      departmentId: IDS.deptMath, code: 'MATH-302', title: 'Algebra II Honors',
      subject: 'Mathematics', gradeLevel: 11, credits: 1.0, room: '204',
      schedule: [
        { day: 'Monday',    startTime: '09:00', endTime: '09:50' },
        { day: 'Wednesday', startTime: '09:00', endTime: '09:50' },
        { day: 'Friday',    startTime: '09:00', endTime: '09:50' },
      ],
      isPublished: true,
    },
    {
      id: IDS.courses.english, schoolId: IDS.school, termId: IDS.term,
      departmentId: IDS.deptELA, code: 'ELA-401', title: 'AP English Language & Composition',
      subject: 'English', gradeLevel: 11, credits: 1.0, room: '112',
      schedule: [
        { day: 'Tuesday',  startTime: '10:00', endTime: '10:50' },
        { day: 'Thursday', startTime: '10:00', endTime: '10:50' },
      ],
      isPublished: true,
    },
    {
      id: IDS.courses.biology, schoolId: IDS.school, termId: IDS.term,
      departmentId: IDS.deptSci, code: 'SCI-210', title: 'AP Biology',
      subject: 'Science', gradeLevel: 11, credits: 1.0, room: '307',
      schedule: [
        { day: 'Monday',    startTime: '11:00', endTime: '11:50' },
        { day: 'Wednesday', startTime: '11:00', endTime: '11:50' },
        { day: 'Friday',    startTime: '11:00', endTime: '11:50' },
      ],
      isPublished: true,
    },
  ];

  for (const c of courses) {
    const { schedule, ...rest } = c;
    await db.course.upsert({
      where:  { id: c.id },
      create: { ...rest, schedule },
      update: {},
    });
  }

  // ── Teacher→Course mapping ───────────────────────────────────────────────────
  for (const courseId of [IDS.courses.algebra, IDS.courses.biology]) {
    await db.teacherCourseMap.upsert({
      where:  { teacherId_courseId: { teacherId: IDS.users.teacher, courseId } },
      create: { teacherId: IDS.users.teacher, courseId, role: 'primary' },
      update: {},
    });
  }
  await db.teacherCourseMap.upsert({
    where:  { teacherId_courseId: { teacherId: IDS.users.teacher2, courseId: IDS.courses.english } },
    create: { teacherId: IDS.users.teacher2, courseId: IDS.courses.english, role: 'primary' },
    update: {},
  });

  // ── Enrollments ──────────────────────────────────────────────────────────────
  for (const courseId of Object.values(IDS.courses)) {
    for (const studentId of [IDS.users.student, IDS.users.student2]) {
      await db.enrollment.upsert({
        where:  { studentId_courseId_termId: { studentId, courseId, termId: IDS.term } },
        create: { studentId, courseId, termId: IDS.term, status: EnrollmentStatus.ACTIVE },
        update: {},
      });
    }
  }

  // ── Course units & content ───────────────────────────────────────────────────
  const algebraUnit = await db.courseUnit.upsert({
    where:  { id: '00000000-0000-0000-0000-000000000041' },
    create: {
      id: '00000000-0000-0000-0000-000000000041',
      courseId: IDS.courses.algebra,
      title: 'Unit 1: Quadratic Functions', position: 0, isPublished: true,
    },
    update: {},
  });

  await db.contentItem.upsert({
    where:  { id: '00000000-0000-0000-0000-000000000051' },
    create: {
      id: '00000000-0000-0000-0000-000000000051',
      unitId: algebraUnit.id,
      type: ContentType.PAGE,
      title: 'Introduction to Quadratic Equations',
      body: '<h2>What is a Quadratic?</h2><p>A quadratic equation takes the form ax² + bx + c = 0…</p>',
      position: 0, isPublished: true,
    },
    update: {},
  });

  // ── Assignments ──────────────────────────────────────────────────────────────
  const assignmentId = '00000000-0000-0000-0000-000000000061';
  await db.assignment.upsert({
    where:  { id: assignmentId },
    create: {
      id: assignmentId,
      courseId: IDS.courses.algebra,
      title: 'Problem Set 3: Factoring Quadratics',
      description: 'Complete all 15 problems. Show your work for full credit.',
      type: AssignmentType.HOMEWORK,
      category: 'homework',
      pointsPossible: 100,
      weight: 1.0,
      dueAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      isPublished: true,
    },
    update: {},
  });

  // ── School announcement ──────────────────────────────────────────────────────
  await db.announcement.upsert({
    where:  { id: '00000000-0000-0000-0000-000000000071' },
    create: {
      id: '00000000-0000-0000-0000-000000000071',
      schoolId: IDS.school,
      authorId: IDS.users.admin,
      title: 'AP Exam Registration Deadline — January 31',
      body:  'All students planning to take AP exams must register through the main office by January 31st. Late registrations will not be accepted.',
      audience: ['student', 'parent'],
      isPinned: true,
    },
    update: {},
  });

  console.log('✅  Seed complete. Demo accounts:');
  console.log('   student@cps.edu  / demo  (Student — Jordan Williams)');
  console.log('   teacher@cps.edu  / demo  (Teacher — Maria Chen)');
  console.log('   admin@cps.edu    / demo  (Admin   — David Okafor)');
  console.log('   parent@cps.edu   / demo  (Parent  — Sandra Williams)');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());
