import { z } from 'zod';

export const uuidSchema = z.string().uuid();
export const isoDateSchema = z.coerce.date();
export const jsonSchema: z.ZodType<unknown> = z.unknown();

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  search: z.string().trim().min(1).max(128).optional(),
  sortBy: z.string().trim().min(1).max(64).optional(),
  sortDir: z.enum(['asc', 'desc']).default('desc'),
  includeDeleted: z.coerce.boolean().default(false),
}).passthrough();

const readonlyKeys = ['id', 'schoolId', 'createdAt', 'updatedAt', 'computedAt', 'occurredAt'] as const;

export function rejectReadonlyFields<T extends z.ZodRawShape>(shape: T) {
  return z.object(shape).strict().superRefine((value, ctx) => {
    for (const key of readonlyKeys) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: [key], message: `${key} is managed by the server` });
      }
    }
  });
}

export const schoolCreateSchema = rejectReadonlyFields({ slug: z.string().min(2).max(64), name: z.string().min(1).max(256), district: z.string().min(1).max(256), address: z.string().optional(), phone: z.string().optional(), timezone: z.string().default('America/Chicago'), locale: z.string().default('en'), logoUrl: z.string().url().optional(), settings: jsonSchema.optional(), isActive: z.boolean().optional() });
export const departmentCreateSchema = rejectReadonlyFields({ name: z.string().min(1).max(128), code: z.string().min(1).max(16), headUserId: uuidSchema.optional() });
export const academicTermCreateSchema = rejectReadonlyFields({ name: z.string().min(1).max(64), code: z.string().min(1).max(16), startDate: isoDateSchema, endDate: isoDateSchema, isCurrent: z.boolean().optional() });
export const userCreateSchema = rejectReadonlyFields({ email: z.string().email(), firstName: z.string().min(1).max(64), lastName: z.string().min(1).max(64), displayName: z.string().optional(), avatarUrl: z.string().url().optional(), phone: z.string().optional(), locale: z.string().optional(), timezone: z.string().optional(), isActive: z.boolean().optional() });
export const userSessionCreateSchema = rejectReadonlyFields({ userId: uuidSchema, token: z.string().min(32), refreshToken: z.string().min(32).optional(), userAgent: z.string().optional(), ipAddress: z.string().optional(), expiresAt: isoDateSchema });
export const schoolUserCreateSchema = rejectReadonlyFields({ userId: uuidSchema, sisId: z.string().optional(), isActive: z.boolean().optional() });
export const roleCreateSchema = rejectReadonlyFields({ name: z.string().min(1).max(64), displayName: z.string().min(1).max(128), description: z.string().optional(), isSystem: z.boolean().optional() });
export const permissionCreateSchema = rejectReadonlyFields({ resource: z.string().min(1).max(64), action: z.string().min(1).max(64), scope: z.enum(['own', 'school', 'global']).default('own'), description: z.string().optional() });
export const rolePermissionCreateSchema = rejectReadonlyFields({ roleId: uuidSchema, permissionId: uuidSchema });
export const userRoleCreateSchema = rejectReadonlyFields({ userId: uuidSchema, roleId: uuidSchema, expiresAt: isoDateSchema.optional() });
export const adminProfileCreateSchema = rejectReadonlyFields({ userId: uuidSchema, title: z.string().optional(), permissions: jsonSchema.optional() });
export const teacherProfileCreateSchema = rejectReadonlyFields({ userId: uuidSchema, employeeId: z.string().optional(), certification: z.string().optional(), subjects: z.array(z.string()).optional(), bio: z.string().optional(), officeHours: jsonSchema.optional() });
export const studentProfileCreateSchema = rejectReadonlyFields({ userId: uuidSchema, gradeLevel: z.number().int().min(1).max(12), graduationYear: z.number().int().optional(), gpa: z.number().optional(), counselorId: uuidSchema.optional(), iepStatus: z.boolean().optional(), ellStatus: z.boolean().optional() });
export const parentProfileCreateSchema = rejectReadonlyFields({ userId: uuidSchema, relationship: z.string().optional(), preferredContact: z.string().optional() });
export const studentParentMapCreateSchema = rejectReadonlyFields({ studentId: uuidSchema, parentId: uuidSchema, isPrimary: z.boolean().optional() });

export const courseCreateSchema = rejectReadonlyFields({ termId: uuidSchema.optional(), departmentId: uuidSchema.optional(), code: z.string().min(1).max(32), title: z.string().min(1).max(256), description: z.string().optional(), subject: z.string().min(1).max(64), gradeLevel: z.number().int().optional(), credits: z.number().optional(), maxEnrollment: z.number().int().optional(), room: z.string().optional(), schedule: jsonSchema.optional(), syllabus: z.string().optional(), coverImageUrl: z.string().url().optional(), isPublished: z.boolean().optional(), isArchived: z.boolean().optional(), settings: jsonSchema.optional() });
export const teacherCourseMapCreateSchema = rejectReadonlyFields({ teacherId: uuidSchema, courseId: uuidSchema, role: z.string().optional() });
export const enrollmentCreateSchema = rejectReadonlyFields({ studentId: uuidSchema, courseId: uuidSchema, termId: uuidSchema, status: z.string().optional(), finalGrade: z.number().optional(), letterGrade: z.string().optional() });
export const courseUnitCreateSchema = rejectReadonlyFields({ courseId: uuidSchema, title: z.string().min(1).max(256), description: z.string().optional(), position: z.number().int().optional(), unlockAt: isoDateSchema.optional(), isPublished: z.boolean().optional() });
export const contentItemCreateSchema = rejectReadonlyFields({ unitId: uuidSchema, title: z.string().min(1).max(256), type: z.string(), body: z.string().optional(), url: z.string().url().optional(), fileKey: z.string().optional(), durationSec: z.number().int().optional(), position: z.number().int().optional(), isRequired: z.boolean().optional(), metadata: jsonSchema.optional() });
export const contentProgressCreateSchema = rejectReadonlyFields({ userId: uuidSchema, contentId: uuidSchema, status: z.string().optional(), percentComplete: z.number().min(0).max(100).optional(), timeSpentSec: z.number().int().optional(), lastPosition: z.number().int().optional() });

export const assignmentCreateSchema = rejectReadonlyFields({ courseId: uuidSchema, title: z.string().min(1).max(256), description: z.string().optional(), type: z.string().optional(), category: z.string().optional(), pointsPossible: z.number(), weight: z.number().optional(), dueAt: isoDateSchema.optional(), availableFrom: isoDateSchema.optional(), lockAt: isoDateSchema.optional(), allowLateSubmit: z.boolean().optional(), latePenaltyPct: z.number().optional(), submissionType: z.string().optional(), rubricId: uuidSchema.optional(), isPublished: z.boolean().optional(), settings: jsonSchema.optional() });
export const rubricCreateSchema = rejectReadonlyFields({ title: z.string().min(1).max(256), description: z.string().optional(), criteria: jsonSchema });
export const questionCreateSchema = rejectReadonlyFields({ assignmentId: uuidSchema, type: z.string(), prompt: z.string().min(1), options: jsonSchema.optional(), correctAnswer: z.string().optional(), explanation: z.string().optional(), pointValue: z.number(), position: z.number().int().optional(), metadata: jsonSchema.optional() });
export const submissionCreateSchema = rejectReadonlyFields({ assignmentId: uuidSchema, studentId: uuidSchema, status: z.string().optional(), body: z.string().optional(), fileKeys: z.array(z.string()).optional(), submittedAt: isoDateSchema.optional(), score: z.number().optional(), feedback: z.string().optional(), rubricScores: jsonSchema.optional(), isLate: z.boolean().optional(), attemptNumber: z.number().int().optional(), plagiarismScore: z.number().optional() });
export const submissionResponseCreateSchema = rejectReadonlyFields({ submissionId: uuidSchema, questionId: uuidSchema, answer: jsonSchema, score: z.number().optional(), feedback: z.string().optional() });
export const gradeCreateSchema = rejectReadonlyFields({ courseId: uuidSchema, assignmentId: uuidSchema.optional(), submissionId: uuidSchema.optional(), studentId: uuidSchema, scorerId: uuidSchema.optional(), score: z.number(), pointsPossible: z.number(), letterGrade: z.string().optional(), feedback: z.string().optional(), status: z.enum(['draft', 'posted', 'returned']).optional() });

export const announcementCreateSchema = rejectReadonlyFields({ courseId: uuidSchema.optional(), authorId: uuidSchema, title: z.string().min(1).max(256), body: z.string().min(1), audience: z.string().optional(), isPinned: z.boolean().optional(), publishAt: isoDateSchema.optional(), expiresAt: isoDateSchema.optional() });
export const messageThreadCreateSchema = rejectReadonlyFields({ subject: z.string().max(256).optional(), participants: z.array(uuidSchema).min(1), isArchived: z.boolean().optional(), lastMessageAt: isoDateSchema.optional() });
export const messageCreateSchema = rejectReadonlyFields({ threadId: uuidSchema, senderId: uuidSchema, body: z.string().min(1), isRead: z.boolean().optional(), readAt: isoDateSchema.optional() });
export const notificationCreateSchema = rejectReadonlyFields({ userId: uuidSchema, type: z.string().max(64), title: z.string().min(1).max(256), body: z.string().optional(), data: jsonSchema.optional(), readAt: isoDateSchema.optional() });

export const analyticsEventCreateSchema = rejectReadonlyFields({ userId: uuidSchema, sessionId: uuidSchema.optional(), event: z.string().min(1).max(128), properties: jsonSchema.optional(), occurredAt: isoDateSchema.optional() });
export const riskScoreCreateSchema = rejectReadonlyFields({ studentId: uuidSchema, score: z.number().min(0).max(1), factors: jsonSchema, tier: z.string().max(16), modelVersion: z.string().max(32) });
export const aiConversationCreateSchema = rejectReadonlyFields({ userId: uuidSchema, mode: z.string().max(32), context: jsonSchema.optional(), messages: jsonSchema.optional(), tokenCount: z.number().int().optional() });
export const contentEmbeddingCreateSchema = rejectReadonlyFields({ contentId: uuidSchema, chunkIndex: z.number().int().optional(), chunkText: z.string().min(1) });

export const plagiarismReportCreateSchema = rejectReadonlyFields({ submissionId: uuidSchema, similarityScore: z.number().min(0).max(100), riskLevel: z.string().max(16), matchedSources: jsonSchema.optional(), highlightedText: jsonSchema.optional(), reportUrl: z.string().url().optional(), reviewedBy: uuidSchema.optional(), reviewedAt: isoDateSchema.optional(), reviewNote: z.string().optional(), status: z.string().optional(), engineVersion: z.string().max(32) });
export const aiDetectionReportCreateSchema = rejectReadonlyFields({ submissionId: uuidSchema.optional(), discussionReplyId: uuidSchema.optional(), studentId: uuidSchema, textHash: z.string().max(64), textLength: z.number().int(), aiProbability: z.number().min(0).max(100), confidenceLevel: z.string().max(16), riskLevel: z.string().max(16), perplexityScore: z.number(), burstinessScore: z.number(), stylometricScore: z.number(), vocabularyRichnessScore: z.number(), sentenceLengthVariance: z.number(), writingHistoryDeviation: z.number(), flaggedExcerpts: jsonSchema.optional(), explanation: z.string(), recommendations: jsonSchema.optional(), status: z.string().optional(), engineVersion: z.string().max(32) });
export const studentWritingBaselineCreateSchema = rejectReadonlyFields({ studentId: uuidSchema, avgSentenceLength: z.number(), sentenceLengthStdDev: z.number(), avgWordLength: z.number(), wordLengthStdDev: z.number(), typeTokenRatio: z.number(), ttrStdDev: z.number(), avgPerplexity: z.number(), burstinessIndex: z.number(), topTrigrams: jsonSchema.optional(), submissionCount: z.number().int().optional() });

export const videoSessionCreateSchema = rejectReadonlyFields({ courseId: uuidSchema.optional(), hostId: uuidSchema, title: z.string().min(1).max(256), description: z.string().optional(), platform: z.string().optional(), externalMeetingId: z.string().optional(), externalJoinUrl: z.string().url().optional(), scheduledAt: isoDateSchema, durationMinutes: z.number().int().optional(), startedAt: isoDateSchema.optional(), endedAt: isoDateSchema.optional(), status: z.string().optional(), recordingUrl: z.string().url().optional(), recordingKey: z.string().optional(), settings: jsonSchema.optional() });
export const videoAttendanceLogCreateSchema = rejectReadonlyFields({ sessionId: uuidSchema, userId: uuidSchema, joinedAt: isoDateSchema.optional(), leftAt: isoDateSchema.optional(), durationSec: z.number().int().optional(), ipAddress: z.string().optional() });
export const attendanceRecordCreateSchema = rejectReadonlyFields({ studentId: uuidSchema, courseId: uuidSchema, date: isoDateSchema, status: z.string().optional(), minutesLate: z.number().int().optional(), note: z.string().optional(), recordedBy: uuidSchema.optional() });

export const discussionThreadCreateSchema = rejectReadonlyFields({ courseId: uuidSchema.optional(), authorId: uuidSchema, title: z.string().min(3).max(512), body: z.string().min(1), tags: z.array(z.string()).optional(), isPinned: z.boolean().optional(), isLocked: z.boolean().optional() });
export const discussionReplyCreateSchema = rejectReadonlyFields({ threadId: uuidSchema, parentId: uuidSchema.optional(), authorId: uuidSchema, body: z.string().min(1), isTeacherAnswer: z.boolean().optional() });
export const discussionUpvoteCreateSchema = rejectReadonlyFields({ userId: uuidSchema, threadId: uuidSchema.optional(), replyId: uuidSchema.optional() });
export const discussionAttachmentCreateSchema = rejectReadonlyFields({ threadId: uuidSchema, fileKey: z.string().min(1), fileName: z.string().min(1).max(256), fileMimeType: z.string().max(128), fileSizeBytes: z.number().int() });

export const libraryResourceCreateSchema = rejectReadonlyFields({ addedBy: uuidSchema, title: z.string().min(1).max(512), description: z.string().optional(), type: z.string(), subject: z.string().optional(), gradeLevel: z.number().int().optional(), authors: z.array(z.string()).optional(), publisher: z.string().optional(), publishedYear: z.number().int().optional(), isbn: z.string().optional(), doi: z.string().optional(), url: z.string().url().optional(), fileKey: z.string().optional(), fileMimeType: z.string().optional(), fileSizeBytes: z.number().int().optional(), coverImageUrl: z.string().url().optional(), tags: z.array(z.string()).optional(), accessLevel: z.string().optional(), isActive: z.boolean().optional() });
export const writingTemplateCreateSchema = rejectReadonlyFields({ createdBy: uuidSchema.optional(), name: z.string().min(1).max(256), description: z.string().optional(), type: z.string(), subject: z.string().optional(), gradeLevel: z.number().int().optional(), structure: jsonSchema, citationStyle: z.string().optional(), isSystem: z.boolean().optional(), isActive: z.boolean().optional() });
export const writingDocumentCreateSchema = rejectReadonlyFields({ userId: uuidSchema, templateId: uuidSchema.optional(), assignmentId: uuidSchema.optional(), title: z.string().min(1).max(512), body: z.string(), citationStyle: z.string().optional(), citations: jsonSchema.optional(), wordCount: z.number().int().optional(), versionHistory: jsonSchema.optional(), grammarIssues: jsonSchema.optional(), outlineData: jsonSchema.optional(), isShared: z.boolean().optional() });

export const integrationCreateSchema = rejectReadonlyFields({ type: z.string().min(1).max(32), name: z.string().min(1).max(128), config: jsonSchema, isActive: z.boolean().optional(), lastSyncAt: isoDateSchema.optional() });
export const webhookCreateSchema = rejectReadonlyFields({ url: z.string().url(), events: z.array(z.string()).min(1), secret: z.string().min(16), isActive: z.boolean().optional() });
export const auditLogCreateSchema = rejectReadonlyFields({ actorId: uuidSchema.optional(), targetId: uuidSchema.optional(), resource: z.string().min(1).max(64), action: z.string().min(1).max(64), diff: jsonSchema.optional(), ipAddress: z.string().optional(), userAgent: z.string().optional() });
export const metricsSnapshotCreateSchema = rejectReadonlyFields({ scope: z.string().max(16), scopeId: uuidSchema, periodType: z.string().max(16), periodStart: isoDateSchema, periodEnd: isoDateSchema, metrics: jsonSchema });

export const behaviorIncidentCreateSchema = rejectReadonlyFields({
  studentId: uuidSchema,
  reporterId: uuidSchema.optional(),
  courseId: uuidSchema.optional(),
  occurredAt: isoDateSchema.optional(),
  category: z.string().min(1).max(64),
  severity: z.enum(['minor', 'moderate', 'major', 'critical']),
  location: z.string().max(64).optional(),
  description: z.string().min(1),
  actionTaken: z.string().optional(),
  resolution: z.string().optional(),
  resolvedAt: isoDateSchema.optional(),
  status: z.enum(['open', 'resolved', 'escalated']).optional(),
});

export const mtssInterventionCreateSchema = rejectReadonlyFields({
  studentId: uuidSchema,
  ownerId: uuidSchema.optional(),
  tier: z.number().int().min(1).max(3),
  domain: z.enum(['academic', 'behavior', 'attendance', 'sel']),
  goal: z.string().min(1),
  strategy: z.string().min(1),
  frequency: z.string().max(64).optional(),
  startDate: isoDateSchema,
  endDate: isoDateSchema.optional(),
  reviewCycleDays: z.number().int().min(1).max(180).optional(),
  status: z.enum(['active', 'paused', 'completed', 'escalated', 'discontinued']).optional(),
  progressNotes: jsonSchema.optional(),
  outcomeData: jsonSchema.optional(),
});

export function updateSchema(createSchema: z.ZodTypeAny) {
  if (createSchema instanceof z.ZodEffects) {
    const inner = createSchema.innerType();
    if (inner instanceof z.ZodObject) return inner.partial().strict();
  }
  if (createSchema instanceof z.ZodObject) return createSchema.partial().strict();
  return z.record(z.unknown());
}
