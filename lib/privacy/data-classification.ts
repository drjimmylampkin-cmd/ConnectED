export type DataClassification = 'public' | 'internal' | 'restricted_record' | 'highly_restricted_record' | 'credential_secret';

export interface ClassificationRule {
  resource: string;
  classification: DataClassification;
  allowedExports: string[];
  auditRequired: boolean;
  retention: 'tenant_policy' | 'session_lifetime' | 'legal_hold';
}

const RULES: ClassificationRule[] = [
  { resource: 'schools', classification: 'internal', allowedExports: ['school_admin', 'super_admin'], auditRequired: true, retention: 'tenant_policy' },
  { resource: 'users', classification: 'restricted_record', allowedExports: ['student', 'parent', 'school_admin', 'super_admin'], auditRequired: true, retention: 'tenant_policy' },
  { resource: 'grades', classification: 'highly_restricted_record', allowedExports: ['student', 'parent', 'teacher', 'school_admin', 'super_admin'], auditRequired: true, retention: 'tenant_policy' },
  { resource: 'submissions', classification: 'restricted_record', allowedExports: ['student', 'parent', 'teacher', 'school_admin', 'super_admin'], auditRequired: true, retention: 'tenant_policy' },
  { resource: 'attendanceRecords', classification: 'restricted_record', allowedExports: ['student', 'parent', 'teacher', 'school_admin', 'super_admin'], auditRequired: true, retention: 'tenant_policy' },
  { resource: 'riskScores', classification: 'highly_restricted_record', allowedExports: ['teacher', 'school_admin', 'super_admin'], auditRequired: true, retention: 'tenant_policy' },
  { resource: 'behaviorIncidents', classification: 'highly_restricted_record', allowedExports: ['teacher', 'school_admin', 'super_admin'], auditRequired: true, retention: 'tenant_policy' },
  { resource: 'mtssInterventions', classification: 'highly_restricted_record', allowedExports: ['teacher', 'school_admin', 'super_admin'], auditRequired: true, retention: 'tenant_policy' },
  { resource: 'aiConversations', classification: 'highly_restricted_record', allowedExports: ['student', 'teacher', 'school_admin', 'super_admin'], auditRequired: true, retention: 'tenant_policy' },
  { resource: 'integrations', classification: 'credential_secret', allowedExports: ['super_admin'], auditRequired: true, retention: 'legal_hold' },
  { resource: 'userSessions', classification: 'credential_secret', allowedExports: ['super_admin'], auditRequired: true, retention: 'session_lifetime' },
];

const DEFAULT_RULE: ClassificationRule = {
  resource: '*',
  classification: 'internal',
  allowedExports: ['school_admin', 'super_admin'],
  auditRequired: true,
  retention: 'tenant_policy',
};

export function classifyResource(resource: string): ClassificationRule {
  return RULES.find((rule) => rule.resource === resource) ?? { ...DEFAULT_RULE, resource };
}

export function isHighlyRestrictedRecord(resource: string): boolean {
  return classifyResource(resource).classification === 'highly_restricted_record';
}

export function canExportResource(resource: string, roles: string[]): boolean {
  const rule = classifyResource(resource);
  return rule.allowedExports.some((role) => roles.includes(role));
}

export const DATA_CLASSIFICATION_RULES = RULES;
