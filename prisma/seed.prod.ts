/**
 * Production seed — safe to run against a live database.
 *
 * Creates only structural data: school, academic term, departments, and
 * system roles. No demo users or test credentials are inserted.
 *
 * Run with:  npx tsx prisma/seed.prod.ts
 */

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { PrismaClient } = require('@prisma/client') as typeof import('@prisma/client');

const db = new PrismaClient();

const IDS = {
  school:   process.env.SEED_SCHOOL_ID   ?? '00000000-0000-0000-0000-000000000099',
  term:     process.env.SEED_TERM_ID     ?? '00000000-0000-0000-0000-000000000088',
  deptMath: '00000000-0000-0000-0000-000000000010',
  deptELA:  '00000000-0000-0000-0000-000000000011',
  deptSci:  '00000000-0000-0000-0000-000000000012',
  roles: {
    student:  '00000000-0000-0000-0000-000000000021',
    teacher:  '00000000-0000-0000-0000-000000000022',
    admin:    '00000000-0000-0000-0000-000000000023',
    parent:   '00000000-0000-0000-0000-000000000024',
    counselor:'00000000-0000-0000-0000-000000000025',
  },
};

async function main() {
  console.log('🌱  Production seed starting…');

  const schoolName     = process.env.SEED_SCHOOL_NAME     ?? 'Abraham Lincoln High School';
  const schoolSlug     = process.env.SEED_SCHOOL_SLUG     ?? 'lincoln-hs';
  const schoolDistrict = process.env.SEED_SCHOOL_DISTRICT ?? 'Chicago Public Schools';

  await db.school.upsert({
    where:  { id: IDS.school },
    create: {
      id: IDS.school, slug: schoolSlug, name: schoolName,
      district: schoolDistrict, timezone: 'America/Chicago',
    },
    update: {},
  });

  await db.academicTerm.upsert({
    where:  { id: IDS.term },
    create: {
      id: IDS.term, schoolId: IDS.school, name: 'Fall 2025–26', code: 'F25',
      startDate: new Date('2025-08-25'), endDate: new Date('2026-01-17'), isCurrent: true,
    },
    update: { isCurrent: true },
  });

  for (const [id, name, code] of [
    [IDS.deptMath, 'Mathematics', 'MATH'],
    [IDS.deptELA,  'English Language Arts', 'ELA'],
    [IDS.deptSci,  'Science', 'SCI'],
  ] as [string, string, string][]) {
    await db.department.upsert({
      where:  { id },
      create: { id, schoolId: IDS.school, name, code },
      update: {},
    });
  }

  const roleDefs = [
    { id: IDS.roles.student,   name: 'student',      displayName: 'Student',          isSystem: true },
    { id: IDS.roles.teacher,   name: 'teacher',      displayName: 'Teacher',          isSystem: true },
    { id: IDS.roles.admin,     name: 'school_admin', displayName: 'School Admin',     isSystem: true },
    { id: IDS.roles.parent,    name: 'parent',       displayName: 'Parent/Guardian',  isSystem: true },
    { id: IDS.roles.counselor, name: 'counselor',    displayName: 'Counselor',        isSystem: true },
  ];

  for (const role of roleDefs) {
    await db.role.upsert({
      where:  { id: role.id },
      create: { ...role, schoolId: IDS.school },
      update: {},
    });
  }

  console.log('✅  Production seed complete.');
  console.log('   Next: create users via the admin panel or a separate user import script.');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());
