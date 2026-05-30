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

export interface AgentRateLimit {
  /** Per-user request cap inside the rolling window. */
  max: number;
  /** Window size in seconds. */
  windowSec: number;
}

/**
 * Default rate limit applied to any agent that does not declare its own.
 * Conservative: 30 runs per hour per user. LLM-heavy agents should
 * override this with a tighter budget; deterministic-only agents can
 * relax it.
 */
export const DEFAULT_AGENT_RATE_LIMIT: AgentRateLimit = {
  max: 30,
  windowSec: 3600,
};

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
  /**
   * Per-agent rate limit, separate from the route-level guardRoute
   * limit. Lets us throttle expensive LLM-backed agents harder than
   * cheap deterministic ones without overloading the per-user RBAC
   * limit.
   */
  rateLimit?: AgentRateLimit;
}

export function getAgentRateLimit(definition: AgentDefinition): AgentRateLimit {
  return definition.rateLimit ?? DEFAULT_AGENT_RATE_LIMIT;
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
    rateLimit: { max: 60, windowSec: 3600 },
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
    rateLimit: { max: 60, windowSec: 3600 },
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
    rateLimit: { max: 40, windowSec: 3600 },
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
    rateLimit: { max: 40, windowSec: 3600 },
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
    rateLimit: { max: 20, windowSec: 3600 },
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
    rateLimit: { max: 60, windowSec: 3600 },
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
    rateLimit: { max: 60, windowSec: 3600 },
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
    rateLimit: { max: 30, windowSec: 3600 },
  },
};

export const AGENT_KEYS: readonly AgentKey[] = Object.keys(AGENT_REGISTRY) as AgentKey[];
