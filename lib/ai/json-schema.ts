import { z } from 'zod';

export const citationSchema = z.object({
  sourceId: z.string().min(1),
  sourceType: z.enum(['course', 'assignment', 'content', 'grade', 'submission', 'rubric', 'writing_template', 'analytics']),
  title: z.string().min(1),
  excerpt: z.string().min(1).max(1200),
});

export const tutorResponseSchema = z.object({
  answer: z.string().min(1).max(5000),
  citations: z.array(citationSchema).min(1),
  followUpQuestions: z.array(z.string().min(1).max(240)).min(1).max(5),
  unavailable: z.literal(false).default(false),
}).strict();

export const studyPlanSchema = z.object({
  plan: z.array(z.object({
    sourceId: z.string().min(1),
    title: z.string().min(1).max(160),
    reason: z.string().min(1).max(500),
    estimatedMinutes: z.number().int().min(5).max(240),
    priority: z.enum(['low', 'medium', 'high']),
    activities: z.array(z.string().min(1).max(240)).min(1).max(8),
  }).strict()).min(1).max(12),
  citations: z.array(citationSchema).min(1),
}).strict();

export const essayFeedbackSchema = z.object({
  strengths: z.array(z.string().min(1).max(500)).min(1).max(6),
  improvements: z.array(z.string().min(1).max(500)).min(1).max(8),
  grammarStyle: z.array(z.object({
    excerpt: z.string().min(1).max(500),
    suggestion: z.string().min(1).max(500),
    rationale: z.string().min(1).max(500),
  }).strict()).max(10),
  rubricFeedback: z.array(z.object({
    criterion: z.string().min(1).max(160),
    evidence: z.string().min(1).max(700),
    nextStep: z.string().min(1).max(500),
  }).strict()).max(12),
  citations: z.array(citationSchema).min(1),
  grade: z.null().describe('Essay feedback must not fabricate a grade.'),
  plagiarismClaim: z.null().describe('Essay feedback must not make plagiarism claims.'),
}).strict();

export const riskSummarySchema = z.object({
  summary: z.string().min(1).max(1200),
  recommendations: z.array(z.string().min(1).max(300)).min(1).max(6),
  citedFactors: z.array(z.string().min(1).max(80)).min(1),
}).strict();

export const gradeSuggestionSchema = z.object({
  rubricNotes: z.array(z.object({
    criterion: z.string().min(1).max(160),
    evidence: z.string().min(1).max(700),
    suggestedBand: z.string().min(1).max(120).optional(),
  }).strict()).min(1),
  feedbackDraft: z.string().min(1).max(3000),
  suggestedScore: z.null(),
  requiresTeacherDecision: z.literal(true),
}).strict();

export type TutorResponse = z.infer<typeof tutorResponseSchema>;
export type StudyPlan = z.infer<typeof studyPlanSchema>;
export type EssayFeedback = z.infer<typeof essayFeedbackSchema>;
export type RiskSummary = z.infer<typeof riskSummarySchema>;
export type GradeSuggestion = z.infer<typeof gradeSuggestionSchema>;

export function parseProviderJson<T>(text: string, schema: z.ZodSchema<T>): T {
  const trimmed = text.trim();
  const jsonText = trimmed.startsWith('{') ? trimmed : trimmed.slice(trimmed.indexOf('{'), trimmed.lastIndexOf('}') + 1);
  if (!jsonText || !jsonText.startsWith('{')) {
    throw new AIValidationError('AI provider returned non-JSON content');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (error) {
    throw new AIValidationError('AI provider returned malformed JSON', { cause: error });
  }
  const result = schema.safeParse(parsed);
  if (!result.success) {
    throw new AIValidationError('AI provider JSON failed schema validation', { issues: result.error.issues });
  }
  return result.data;
}

export class AIValidationError extends Error {
  readonly statusCode = 502;
  constructor(message: string, public readonly details?: unknown) {
    super(message);
    this.name = 'AIValidationError';
  }
}
