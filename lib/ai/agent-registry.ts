import type { PermissionScope } from '@/types/auth';

export type AgentKey =
  | 'academic-risk-advisor'
  | 'business-intelligence-analyst'
  | 'tutor-support-agent'
  | 'integrity-review-assistant'
  | 'parent-communication-drafter';

export interface AgentDefinition {
  key: AgentKey;
  name: string;
  category: 'academic' | 'business' | 'tutoring' | 'integrity' | 'operations';
  description: string;
  requiredPermission: {
    resource: string;
    action: string;
    scope: PermissionScope;
  };
  allowedTools: string[];
}

export const AGENT_REGISTRY: Record<AgentKey, AgentDefinition> = {
  'academic-risk-advisor': {
    key: 'academic-risk-advisor',
    name: 'Academic Risk Advisor',
    category: 'academic',
    description: 'Analyzes academic signals and recommends interventions.',
    requiredPermission: { resource: 'analytics', action: 'read', scope: 'school' },
    allowedTools: ['academic_intelligence', 'recommendation_engine'],
  },
  'business-intelligence-analyst': {
    key: 'business-intelligence-analyst',
    name: 'Business Intelligence Analyst',
    category: 'business',
    description: 'Analyzes school operations, enrollment, attendance, workload, and integrity trends.',
    requiredPermission: { resource: 'analytics', action: 'read', scope: 'school' },
    allowedTools: ['business_intelligence', 'recommendation_engine'],
  },
  'tutor-support-agent': {
    key: 'tutor-support-agent',
    name: 'Tutor Support Agent',
    category: 'tutoring',
    description: 'Creates tutoring plans based on course context and student needs.',
    requiredPermission: { resource: 'ai', action: 'use', scope: 'own' },
    allowedTools: ['academic_intelligence'],
  },
  'integrity-review-assistant': {
    key: 'integrity-review-assistant',
    name: 'Integrity Review Assistant',
    category: 'integrity',
    description: 'Summarizes integrity reports and recommends review next steps.',
    requiredPermission: { resource: 'integrity', action: 'read', scope: 'school' },
    allowedTools: ['academic_intelligence'],
  },
  'parent-communication-drafter': {
    key: 'parent-communication-drafter',
    name: 'Parent Communication Drafter',
    category: 'operations',
    description: 'Drafts parent-safe communication using approved academic facts.',
    requiredPermission: { resource: 'message', action: 'write', scope: 'own' },
    allowedTools: ['academic_intelligence'],
  },
};
