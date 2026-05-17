import type { z } from 'zod';
import * as S from './schemas';
import type { PermissionScope, RoleName } from '@/types/auth';

export type DomainResourceKey = keyof typeof domainConfigs;

export type DomainConfig = {
  key: string;
  delegate: string;
  rbacResource: string;
  readScope?: PermissionScope;
  writeScope?: PermissionScope;
  createSchema: z.ZodTypeAny;
  updateSchema?: z.ZodTypeAny;
  schoolIdField?: string;
  tenantWhere?: (schoolId: string) => Record<string, unknown>;
  injectSchoolId?: boolean;
  searchableFields?: string[];
  defaultSort?: string;
  ownerField?: string;
  studentField?: string;
  teacherField?: string;
  parentField?: string;
  roleReadAccess?: Partial<Record<RoleName, 'own' | 'school' | 'global'>>;
};

const direct = (schoolId: string) => ({ schoolId });
const viaCourse = (schoolId: string) => ({ course: { schoolId } });
const viaAssignmentCourse = (schoolId: string) => ({ assignment: { course: { schoolId } } });
const viaSubmissionAssignmentCourse = (schoolId: string) => ({ submission: { assignment: { course: { schoolId } } } });
const viaUnitCourse = (schoolId: string) => ({ unit: { course: { schoolId } } });
const viaContentUnitCourse = (schoolId: string) => ({ content: { unit: { course: { schoolId } } } });
const viaThread = (schoolId: string) => ({ thread: { schoolId } });
const viaDiscussionReplyThread = (schoolId: string) => ({ reply: { thread: { schoolId } } });
const viaVideoSession = (schoolId: string) => ({ session: { schoolId } });

function cfg(input: DomainConfig): DomainConfig {
  return {
    readScope: 'school',
    writeScope: 'school',
    defaultSort: 'createdAt',
    updateSchema: S.updateSchema(input.createSchema),
    roleReadAccess: { student: 'own', parent: 'own', teacher: 'school', counselor: 'school', school_admin: 'school', super_admin: 'global' },
    ...input,
  };
}

export const domainConfigs = {
  schools: cfg({ key: 'schools', delegate: 'school', rbacResource: 'school', createSchema: S.schoolCreateSchema, tenantWhere: (schoolId) => ({ id: schoolId }), searchableFields: ['name', 'slug', 'district'], defaultSort: 'name', roleReadAccess: { super_admin: 'global' } }),
  departments: cfg({ key: 'departments', delegate: 'department', rbacResource: 'department', createSchema: S.departmentCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, searchableFields: ['name', 'code'] }),
  academicTerms: cfg({ key: 'academicTerms', delegate: 'academicTerm', rbacResource: 'term', createSchema: S.academicTermCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, searchableFields: ['name', 'code'] }),
  users: cfg({ key: 'users', delegate: 'user', rbacResource: 'user', createSchema: S.userCreateSchema, tenantWhere: (schoolId) => ({ schools: { some: { schoolId } } }), searchableFields: ['email', 'firstName', 'lastName'], ownerField: 'id' }),
  userSessions: cfg({ key: 'userSessions', delegate: 'userSession', rbacResource: 'session', createSchema: S.userSessionCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, ownerField: 'userId' }),
  schoolUsers: cfg({ key: 'schoolUsers', delegate: 'schoolUser', rbacResource: 'user', createSchema: S.schoolUserCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, ownerField: 'userId' }),
  roles: cfg({ key: 'roles', delegate: 'role', rbacResource: 'role', createSchema: S.roleCreateSchema, schoolIdField: 'schoolId', tenantWhere: (schoolId) => ({ OR: [{ schoolId }, { schoolId: null }] }), injectSchoolId: true, searchableFields: ['name', 'displayName'] }),
  permissions: cfg({ key: 'permissions', delegate: 'permission', rbacResource: 'permission', createSchema: S.permissionCreateSchema, tenantWhere: () => ({}), roleReadAccess: { school_admin: 'school', super_admin: 'global' } }),
  rolePermissions: cfg({ key: 'rolePermissions', delegate: 'rolePermission', rbacResource: 'role', createSchema: S.rolePermissionCreateSchema, tenantWhere: (schoolId) => ({ role: { OR: [{ schoolId }, { schoolId: null }] } }) }),
  userRoles: cfg({ key: 'userRoles', delegate: 'userRole', rbacResource: 'role', createSchema: S.userRoleCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, ownerField: 'userId' }),
  adminProfiles: cfg({ key: 'adminProfiles', delegate: 'adminProfile', rbacResource: 'profile', createSchema: S.adminProfileCreateSchema, ownerField: 'userId', tenantWhere: (schoolId) => ({ user: { schools: { some: { schoolId } } } }) }),
  teacherProfiles: cfg({ key: 'teacherProfiles', delegate: 'teacherProfile', rbacResource: 'profile', createSchema: S.teacherProfileCreateSchema, ownerField: 'userId', teacherField: 'userId', tenantWhere: (schoolId) => ({ user: { schools: { some: { schoolId } } } }) }),
  studentProfiles: cfg({ key: 'studentProfiles', delegate: 'studentProfile', rbacResource: 'profile', createSchema: S.studentProfileCreateSchema, ownerField: 'userId', studentField: 'userId', tenantWhere: (schoolId) => ({ user: { schools: { some: { schoolId } } } }) }),
  parentProfiles: cfg({ key: 'parentProfiles', delegate: 'parentProfile', rbacResource: 'profile', createSchema: S.parentProfileCreateSchema, ownerField: 'userId', parentField: 'userId', tenantWhere: (schoolId) => ({ user: { schools: { some: { schoolId } } } }) }),
  studentParentMaps: cfg({ key: 'studentParentMaps', delegate: 'studentParentMap', rbacResource: 'family', createSchema: S.studentParentMapCreateSchema, parentField: 'parentId', studentField: 'studentId', tenantWhere: (schoolId) => ({ student: { schools: { some: { schoolId } } } }) }),

  courses: cfg({ key: 'courses', delegate: 'course', rbacResource: 'course', createSchema: S.courseCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, searchableFields: ['code', 'title', 'subject'] }),
  teacherCourseMaps: cfg({ key: 'teacherCourseMaps', delegate: 'teacherCourseMap', rbacResource: 'course', createSchema: S.teacherCourseMapCreateSchema, teacherField: 'teacherId', tenantWhere: (schoolId) => ({ course: { schoolId } }) }),
  enrollments: cfg({ key: 'enrollments', delegate: 'enrollment', rbacResource: 'enrollment', createSchema: S.enrollmentCreateSchema, studentField: 'studentId', tenantWhere: viaCourse }),
  courseUnits: cfg({ key: 'courseUnits', delegate: 'courseUnit', rbacResource: 'course', createSchema: S.courseUnitCreateSchema, tenantWhere: viaCourse, searchableFields: ['title'] }),
  contentItems: cfg({ key: 'contentItems', delegate: 'contentItem', rbacResource: 'content', createSchema: S.contentItemCreateSchema, tenantWhere: viaUnitCourse, searchableFields: ['title'] }),
  contentProgress: cfg({ key: 'contentProgress', delegate: 'contentProgress', rbacResource: 'content', createSchema: S.contentProgressCreateSchema, tenantWhere: viaContentUnitCourse, ownerField: 'userId' }),

  assignments: cfg({ key: 'assignments', delegate: 'assignment', rbacResource: 'assignment', createSchema: S.assignmentCreateSchema, tenantWhere: viaCourse, searchableFields: ['title', 'category'] }),
  rubrics: cfg({ key: 'rubrics', delegate: 'rubric', rbacResource: 'assignment', createSchema: S.rubricCreateSchema, tenantWhere: (schoolId) => ({ assignments: { some: { course: { schoolId } } } }), searchableFields: ['title'] }),
  questions: cfg({ key: 'questions', delegate: 'question', rbacResource: 'assignment', createSchema: S.questionCreateSchema, tenantWhere: viaAssignmentCourse }),
  submissions: cfg({ key: 'submissions', delegate: 'submission', rbacResource: 'submission', createSchema: S.submissionCreateSchema, tenantWhere: viaAssignmentCourse, studentField: 'studentId' }),
  submissionResponses: cfg({ key: 'submissionResponses', delegate: 'submissionResponse', rbacResource: 'submission', createSchema: S.submissionResponseCreateSchema, tenantWhere: viaSubmissionAssignmentCourse }),
  grades: cfg({ key: 'grades', delegate: 'grade', rbacResource: 'grade', createSchema: S.gradeCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, studentField: 'studentId', teacherField: 'scorerId' }),

  announcements: cfg({ key: 'announcements', delegate: 'announcement', rbacResource: 'announcement', createSchema: S.announcementCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, ownerField: 'authorId', searchableFields: ['title', 'body'] }),
  messageThreads: cfg({ key: 'messageThreads', delegate: 'messageThread', rbacResource: 'message', createSchema: S.messageThreadCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, searchableFields: ['subject'] }),
  messages: cfg({ key: 'messages', delegate: 'message', rbacResource: 'message', createSchema: S.messageCreateSchema, tenantWhere: (schoolId) => ({ thread: { schoolId } }), ownerField: 'senderId' }),
  notifications: cfg({ key: 'notifications', delegate: 'notification', rbacResource: 'notification', createSchema: S.notificationCreateSchema, tenantWhere: (schoolId) => ({ user: { schools: { some: { schoolId } } } }), ownerField: 'userId' }),

  analyticsEvents: cfg({ key: 'analyticsEvents', delegate: 'analyticsEvent', rbacResource: 'analytics', createSchema: S.analyticsEventCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, ownerField: 'userId', defaultSort: 'occurredAt' }),
  riskScores: cfg({ key: 'riskScores', delegate: 'riskScore', rbacResource: 'risk', createSchema: S.riskScoreCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, studentField: 'studentId', defaultSort: 'computedAt' }),
  aiConversations: cfg({ key: 'aiConversations', delegate: 'aIConversation', rbacResource: 'ai', createSchema: S.aiConversationCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, ownerField: 'userId' }),
  contentEmbeddings: cfg({ key: 'contentEmbeddings', delegate: 'contentEmbedding', rbacResource: 'content', createSchema: S.contentEmbeddingCreateSchema, tenantWhere: viaContentUnitCourse }),

  plagiarismReports: cfg({ key: 'plagiarismReports', delegate: 'plagiarismReport', rbacResource: 'integrity', createSchema: S.plagiarismReportCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, defaultSort: 'computedAt' }),
  aiDetectionReports: cfg({ key: 'aiDetectionReports', delegate: 'aIDetectionReport', rbacResource: 'integrity', createSchema: S.aiDetectionReportCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, studentField: 'studentId', defaultSort: 'computedAt' }),
  studentWritingBaselines: cfg({ key: 'studentWritingBaselines', delegate: 'studentWritingBaseline', rbacResource: 'integrity', createSchema: S.studentWritingBaselineCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, studentField: 'studentId', defaultSort: 'updatedAt' }),

  videoSessions: cfg({ key: 'videoSessions', delegate: 'videoSession', rbacResource: 'video', createSchema: S.videoSessionCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, teacherField: 'hostId', searchableFields: ['title'] }),
  videoAttendanceLogs: cfg({ key: 'videoAttendanceLogs', delegate: 'videoAttendanceLog', rbacResource: 'video', createSchema: S.videoAttendanceLogCreateSchema, tenantWhere: viaVideoSession, ownerField: 'userId' }),
  attendanceRecords: cfg({ key: 'attendanceRecords', delegate: 'attendanceRecord', rbacResource: 'attendance', createSchema: S.attendanceRecordCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, studentField: 'studentId' }),

  discussionThreads: cfg({ key: 'discussionThreads', delegate: 'discussionThread', rbacResource: 'discussion', createSchema: S.discussionThreadCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, ownerField: 'authorId', searchableFields: ['title', 'body'] }),
  discussionReplies: cfg({ key: 'discussionReplies', delegate: 'discussionReply', rbacResource: 'discussion', createSchema: S.discussionReplyCreateSchema, tenantWhere: viaThread, ownerField: 'authorId' }),
  discussionUpvotes: cfg({ key: 'discussionUpvotes', delegate: 'discussionUpvote', rbacResource: 'discussion', createSchema: S.discussionUpvoteCreateSchema, tenantWhere: (schoolId) => ({ OR: [{ thread: { schoolId } }, { reply: { thread: { schoolId } } }] }), ownerField: 'userId' }),
  discussionAttachments: cfg({ key: 'discussionAttachments', delegate: 'discussionAttachment', rbacResource: 'discussion', createSchema: S.discussionAttachmentCreateSchema, tenantWhere: viaThread }),

  libraryResources: cfg({ key: 'libraryResources', delegate: 'libraryResource', rbacResource: 'library', createSchema: S.libraryResourceCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, ownerField: 'addedBy', searchableFields: ['title', 'description', 'subject'] }),
  writingTemplates: cfg({ key: 'writingTemplates', delegate: 'writingTemplate', rbacResource: 'writing', createSchema: S.writingTemplateCreateSchema, schoolIdField: 'schoolId', tenantWhere: (schoolId) => ({ OR: [{ schoolId }, { schoolId: null }] }), injectSchoolId: true, ownerField: 'createdBy', searchableFields: ['name', 'description'] }),
  writingDocuments: cfg({ key: 'writingDocuments', delegate: 'writingDocument', rbacResource: 'writing', createSchema: S.writingDocumentCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, ownerField: 'userId', searchableFields: ['title', 'body'] }),

  integrations: cfg({ key: 'integrations', delegate: 'integration', rbacResource: 'integration', createSchema: S.integrationCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, searchableFields: ['name', 'type'] }),
  webhooks: cfg({ key: 'webhooks', delegate: 'webhook', rbacResource: 'webhook', createSchema: S.webhookCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true }),
  auditLogs: cfg({ key: 'auditLogs', delegate: 'auditLog', rbacResource: 'audit', createSchema: S.auditLogCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, ownerField: 'actorId', defaultSort: 'occurredAt' }),
  metricsSnapshots: cfg({ key: 'metricsSnapshots', delegate: 'metricsSnapshot', rbacResource: 'analytics', createSchema: S.metricsSnapshotCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, defaultSort: 'computedAt' }),

  behaviorIncidents: cfg({ key: 'behaviorIncidents', delegate: 'behaviorIncident', rbacResource: 'behavior', createSchema: S.behaviorIncidentCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, studentField: 'studentId', defaultSort: 'occurredAt', roleReadAccess: { teacher: 'school', counselor: 'school', school_admin: 'school', super_admin: 'global' } }),
  mtssInterventions: cfg({ key: 'mtssInterventions', delegate: 'mTSSIntervention', rbacResource: 'mtss', createSchema: S.mtssInterventionCreateSchema, schoolIdField: 'schoolId', tenantWhere: direct, injectSchoolId: true, studentField: 'studentId', defaultSort: 'createdAt', roleReadAccess: { teacher: 'school', counselor: 'school', school_admin: 'school', super_admin: 'global' } }),
} as const;

export function getDomainConfig(resource: string): DomainConfig | null {
  return (domainConfigs as Record<string, DomainConfig>)[resource] ?? null;
}
