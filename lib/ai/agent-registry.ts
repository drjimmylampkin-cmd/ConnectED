import type { PermissionScope } from '@/types/auth';

export type AgentKey =
  | 'academic-risk-advisor'
  | 'business-intelligence-analyst'
  | 'tutor-support-agent'
  | 'integrity-review-assistant'
  | 'parent-communication-drafter'
  | 'intervention-planner'
  | 'standards-mastery-coach'
  | 'attendance-nudge-agent';

export type AgentAutonomy = 'off' | 'assistive' | 'recommend' | 'execute_with_approval';

export type AgentCategory =
  | 'academic'
  | 'business'
  | 'tutoring'
  | 'integrity'
  | 'operations'
  | 'intervention';

export interface AgentDefinition {
  key: AgentKey;
  name: string;
  category: AgentCategory;
  description: string;
  requiredPermission: {
    resource: string;
    action: string;
    scope: PermissionScope;
  };
  allowedTools: string[];
  autonomyDefault: AgentAutonomy;
  competitiveAdvantage: string;
}

export const AGENT_REGISTRY: Record<AgentKey, AgentDefinition> = {
  'academic-risk-advisor': {
    key: 'academic-risk-advisor',
    name: 'Academic Risk Advisor',
    category: 'academic',
    description: 'Analyzes academic signals and recommends student-specific interventions.',
    requiredPermission: { resource: 'analytics', action: 'read', scope: 'school' },
    allowedTools: [
      'academic_intelligence',
      'risk_engine',
      'intervention_recommendations',
      'recommendation_engine',
    ],
    autonomyDefault: 'recommend',
    competitiveAdvantage:
      'Turns LMS data into explainable academic intervention actions.',
  },
  'business-intelligence-analyst': {
    key: 'business-intelligence-analyst',
    name: 'Business Intelligence Analyst',
    category: 'business',
    description:
      'Analyzes school operations, enrollment, attendance, workload, and integrity trends.',
    requiredPermission: { resource: 'analytics', action: 'read', scope: 'school' },
    allowedTools: ['business_intelligence', 'recommendation_engine'],
    autonomyDefault: 'recommend',
    competitiveAdvantage:
      'Gives administrators operational insights without manual spreadsheet exports.',
  },
  'tutor-support-agent': {
    key: 'tutor-support-agent',
    name: 'Tutor Support Agent',
    category: 'tutoring',
    description:
      'Creates tutoring plans from course context, standards mastery, and student risk signals.',
    requiredPermission: { resource: 'ai', action: 'use', scope: 'own' },
    allowedTools: ['academic_intelligence', 'standards_mastery'],
    autonomyDefault: 'assistive',
    competitiveAdvantage:
      'Connects AI tutoring to real course and mastery data instead of generic chat.',
  },
  'integrity-review-assistant': {
    key: 'integrity-review-assistant',
    name: 'Integrity Review Assistant',
    category: 'integrity',
    description:
      'Summarizes AI/plagiarism reports and recommends teacher review next steps.',
    requiredPermission: { resource: 'integrity', action: 'read', scope: 'school' },
    allowedTools: ['academic_intelligence'],
    autonomyDefault: 'assistive',
    competitiveAdvantage:
      'Combines academic integrity scoring with teacher-governed due process.',
  },
  'parent-communication-drafter': {
    key: 'parent-communication-drafter',
    name: 'Parent Communication Drafter',
    category: 'operations',
    description: 'Drafts parent-safe communication using approved academic facts.',
    requiredPermission: { resource: 'message', action: 'write', scope: 'own' },
    allowedTools: ['parent_communication_draft'],
    autonomyDefault: 'assistive',
    competitiveAdvantage:
      'Helps teachers communicate earlier, safer, and with less administrative load.',
  },
  'intervention-planner': {
    key: 'intervention-planner',
    name: 'Intervention Planner',
    category: 'intervention',
    description:
      'Creates MTSS/RTI intervention plan recommendations from academic, attendance, and behavior signals.',
    requiredPermission: { resource: 'risk', action: 'write', scope: 'school' },
    allowedTools: [
      'academic_intelligence',
      'risk_engine',
      'intervention_recommendations',
    ],
    autonomyDefault: 'recommend',
    competitiveAdvantage:
      'Bridges analytics and actual MTSS intervention planning.',
  },
  'standards-mastery-coach': {
    key: 'standards-mastery-coach',
    name: 'Standards Mastery Coach',
    category: 'academic',
    description:
      'Identifies standard-level mastery gaps and suggests targeted practice.',
    requiredPermission: { resource: 'analytics', action: 'read', scope: 'school' },
    allowedTools: ['standards_mastery', 'recommendation_engine'],
    autonomyDefault: 'recommend',
    competitiveAdvantage:
      'Turns gradebook data into standards-aligned learning recovery.',
  },
  'attendance-nudge-agent': {
    key: 'attendance-nudge-agent',
    name: 'Attendance Nudge Agent',
    category: 'operations',
    description:
      'Finds attendance-risk patterns and drafts approved outreach recommendations.',
    requiredPermission: { resource: 'attendance', action: 'read', scope: 'school' },
    allowedTools: ['academic_intelligence', 'parent_communication_draft'],
    autonomyDefault: 'assistive',
    competitiveAdvantage:
      'Moves from attendance reporting to proactive engagement.',
  },
};
