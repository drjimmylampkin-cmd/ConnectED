export type DataClassification =
  | 'directory'
  | 'education_record'
  | 'sensitive_student_record'
  | 'operational'
  | 'audit';

export type DataPolicy = {
  classification: DataClassification;
  exportableByGuardian: boolean;
  exportableByStudent: boolean;
  deletableByAdmin: boolean;
  requiresAuditLog: boolean;
  defaultRetentionDays?: number;
};

export const DATA_POLICIES: Record<string, DataPolicy> = {
  User: {
    classification: 'directory',
    exportableByGuardian: true,
    exportableByStudent: true,
    deletableByAdmin: false,
    requiresAuditLog: true,
  },
  StudentProfile: {
    classification: 'sensitive_student_record',
    exportableByGuardian: true,
    exportableByStudent: true,
    deletableByAdmin: false,
    requiresAuditLog: true,
  },
  Submission: {
    classification: 'education_record',
    exportableByGuardian: true,
    exportableByStudent: true,
    deletableByAdmin: false,
    requiresAuditLog: true,
  },
  Grade: {
    classification: 'education_record',
    exportableByGuardian: true,
    exportableByStudent: true,
    deletableByAdmin: false,
    requiresAuditLog: true,
  },
  AttendanceRecord: {
    classification: 'education_record',
    exportableByGuardian: true,
    exportableByStudent: true,
    deletableByAdmin: false,
    requiresAuditLog: true,
  },
  BehaviorIncident: {
    classification: 'sensitive_student_record',
    exportableByGuardian: true,
    exportableByStudent: false,
    deletableByAdmin: false,
    requiresAuditLog: true,
  },
  AIRun: {
    classification: 'operational',
    exportableByGuardian: false,
    exportableByStudent: false,
    deletableByAdmin: true,
    requiresAuditLog: true,
    defaultRetentionDays: 365,
  },
  AuditLog: {
    classification: 'audit',
    exportableByGuardian: false,
    exportableByStudent: false,
    deletableByAdmin: false,
    requiresAuditLog: false,
    defaultRetentionDays: 2555,
  },
};
