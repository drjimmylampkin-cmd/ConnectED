import { db } from '@/lib/db';

export type TutorSource = {
  sourceId: string;
  sourceType: 'course' | 'assignment' | 'content' | 'grade' | 'submission';
  title: string;
  excerpt: string;
};

export type TutorContext = {
  course: { id: string; title: string; subject: string; gradeLevel: number | null };
  sources: TutorSource[];
};

function keywords(text: string): string[] {
  return [...new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 3))].slice(0, 8);
}

export async function buildTutorContext(input: {
  schoolId: string;
  userId: string;
  courseId: string;
  assignmentId?: string;
  question: string;
  database?: typeof db;
}): Promise<TutorContext | null> {
  const database = input.database ?? db;
  const course = await database.course.findFirst({
    where: {
      id: input.courseId,
      schoolId: input.schoolId,
      OR: [
        { enrollments: { some: { studentId: input.userId, status: 'ACTIVE' } } },
        { teachers: { some: { teacherId: input.userId } } },
      ],
    },
    select: { id: true, title: true, subject: true, gradeLevel: true },
  });
  if (!course) return null;

  const terms = keywords(input.question);
  const [assignments, grades, progress, embeddings] = await Promise.all([
    database.assignment.findMany({
      where: { courseId: course.id, ...(input.assignmentId ? { id: input.assignmentId } : {}) },
      orderBy: { dueAt: 'asc' },
      take: 8,
      select: { id: true, title: true, description: true, dueAt: true },
    }),
    database.grade.findMany({
      where: { schoolId: input.schoolId, courseId: course.id, studentId: input.userId },
      orderBy: { createdAt: 'desc' },
      take: 8,
      select: { id: true, score: true, pointsPossible: true, feedback: true, assignmentId: true },
    }).catch(() => []),
    database.contentProgress.findMany({
      where: { userId: input.userId, content: { unit: { courseId: course.id } } },
      take: 12,
      select: { status: true, percentComplete: true, content: { select: { id: true, title: true, body: true } } },
    }),
    database.contentEmbedding.findMany({
      where: {
        content: { unit: { courseId: course.id, course: { schoolId: input.schoolId } } },
        ...(terms.length ? { OR: terms.map((term) => ({ chunkText: { contains: term, mode: 'insensitive' as const } })) } : {}),
      },
      take: 8,
      select: { id: true, chunkText: true, content: { select: { id: true, title: true } } },
    }),
  ]);

  const sources: TutorSource[] = [
    { sourceId: course.id, sourceType: 'course', title: course.title, excerpt: `${course.subject}${course.gradeLevel ? ` grade ${course.gradeLevel}` : ''}` },
    ...assignments.map((assignment) => ({ sourceId: assignment.id, sourceType: 'assignment' as const, title: assignment.title, excerpt: assignment.description ?? `Due ${assignment.dueAt?.toISOString() ?? 'not scheduled'}` })),
    ...grades.map((grade) => ({ sourceId: grade.id, sourceType: 'grade' as const, title: `Grade ${grade.assignmentId ?? grade.id}`, excerpt: `${Number(grade.score)}/${Number(grade.pointsPossible)}${grade.feedback ? ` — ${grade.feedback}` : ''}` })),
    ...progress.map((item) => ({ sourceId: item.content.id, sourceType: 'content' as const, title: item.content.title, excerpt: `${item.status} ${item.percentComplete}% — ${(item.content.body ?? '').slice(0, 600)}` })),
    ...embeddings.map((embedding) => ({ sourceId: embedding.content.id, sourceType: 'content' as const, title: embedding.content.title, excerpt: embedding.chunkText.slice(0, 1000) })),
  ].filter((source) => source.excerpt.trim().length > 0);

  if (sources.length < 2) return null;
  return { course, sources };
}

export function tutorPrompt(question: string, context: TutorContext): string {
  return `Student question: ${question}\n\nUse only these retrieved LMS sources. If the sources do not answer the question, say what is unavailable. Return strict JSON matching the schema.\n\n${context.sources.map((source, index) => `[${index + 1}] ${source.sourceType}:${source.sourceId} ${source.title}\n${source.excerpt}`).join('\n\n')}`;
}
