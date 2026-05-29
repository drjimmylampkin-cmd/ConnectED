import { z } from 'zod';
import { db } from '@/lib/db';
import { assertAIConfigured, generateValidatedJson } from '@/lib/ai/provider';
import {
  assertNoProductionDemoAI,
  requireProviderProvenance,
} from '@/lib/ai/safety';
import { createAIRun, completeAIRun, failAIRun } from '@/lib/ai/run-log';

export type ParentCommunicationPurpose =
  | 'attendance'
  | 'missing_work'
  | 'risk'
  | 'integrity'
  | 'positive_update';

export const parentCommunicationDraftSchema = z.object({
  subject: z.string(),
  body: z.string(),
  tone: z.enum(['supportive', 'urgent', 'neutral']),
  factsUsed: z.array(z.string()),
  cautions: z.array(z.string()),
});

export type ParentCommunicationDraft = z.infer<typeof parentCommunicationDraftSchema>;

export interface ParentCommunicationDraftWithProvenance
  extends ParentCommunicationDraft {
  provider: string;
  model: string;
}

export class StudentNotFoundError extends Error {
  readonly statusCode = 404;
  constructor(message = 'Student not found in school context') {
    super(message);
    this.name = 'StudentNotFoundError';
  }
}

export async function draftParentCommunication(input: {
  schoolId: string;
  teacherId: string;
  studentId: string;
  purpose: ParentCommunicationPurpose;
}): Promise<ParentCommunicationDraftWithProvenance> {
  assertNoProductionDemoAI();
  assertAIConfigured();

  const student = await db.user.findFirst({
    where: {
      id: input.studentId,
      schools: { some: { schoolId: input.schoolId, isActive: true } },
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      studentProfile: { select: { gradeLevel: true } },
      riskScores: {
        where: { schoolId: input.schoolId },
        orderBy: { computedAt: 'desc' },
        take: 1,
        select: { score: true, tier: true, factors: true, computedAt: true },
      },
      submissions: {
        where: { assignment: { course: { schoolId: input.schoolId } } },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          status: true,
          isLate: true,
          assignment: { select: { title: true } },
        },
      },
    },
  });

  if (!student) {
    throw new StudentNotFoundError();
  }

  const attendance = await db.attendanceRecord.findMany({
    where: { schoolId: input.schoolId, studentId: input.studentId },
    orderBy: { date: 'desc' },
    take: 20,
    select: { status: true, date: true },
  });

  const runInput = {
    purpose: input.purpose,
    student: {
      id: student.id,
      firstName: student.firstName,
      lastName: student.lastName,
      gradeLevel: student.studentProfile?.gradeLevel ?? null,
    },
    risk: student.riskScores[0] ?? null,
    recentSubmissions: student.submissions.map((s) => ({
      status: s.status,
      isLate: s.isLate,
      assignmentTitle: s.assignment.title,
    })),
    recentAttendance: attendance.map((a) => ({
      status: a.status,
      date: a.date.toISOString(),
    })),
  };

  const run = await createAIRun({
    schoolId: input.schoolId,
    userId: input.teacherId,
    mode: 'parent_communication',
    promptVersion: 'parent-communication-v1',
    input: runInput,
  });

  try {
    const response = await generateValidatedJson(
      {
        mode: 'essay_feedback',
        maxTokens: 1000,
        system:
          'You draft parent-safe school communications using only supplied facts. Do not diagnose, shame, speculate, or reveal unsupported claims. Maintain a respectful, supportive tone and recommend next steps. Return strict JSON only.',
        prompt: JSON.stringify(runInput),
        metadata: {
          schoolId: input.schoolId,
          teacherId: input.teacherId,
          studentId: input.studentId,
          purpose: input.purpose,
        },
      },
      parentCommunicationDraftSchema,
    );

    requireProviderProvenance(response);

    await completeAIRun({
      id: run.id,
      provider: response.provider,
      model: response.model,
      output: response.output,
      tokenUsage: response.tokenUsage ?? {},
      provenance: {
        sourceType: 'llm',
        provider: response.provider,
        model: response.model,
        degraded: response.degraded,
        mode: 'parent_communication',
      },
    });

    return {
      ...response.output,
      provider: response.provider,
      model: response.model,
    };
  } catch (error) {
    await failAIRun({ id: run.id, error });
    throw error;
  }
}
