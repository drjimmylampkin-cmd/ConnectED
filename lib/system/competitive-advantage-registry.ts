/**
 * Competitive advantage registry — names the differentiating capabilities
 * ConnectED claims relative to a generic LMS. Each entry maps a moat to
 * the routes and modules that prove it, so admins, sales engineering,
 * and operators can audit what the differentiation is grounded in.
 */

export type CompetitiveMoatType =
  | 'workflow'
  | 'data'
  | 'ai'
  | 'governance'
  | 'integration';

export type CompetitiveProductionRisk = 'low' | 'medium' | 'high';

export type CompetitiveBuildPriority = 'P0' | 'P1' | 'P2';

export interface CompetitiveAdvantage {
  key: string;
  title: string;
  description: string;
  capabilityRoutes: string[];
  proofModules: string[];
  moatType: CompetitiveMoatType;
  productionRisk: CompetitiveProductionRisk;
  buildPriority: CompetitiveBuildPriority;
}

export const COMPETITIVE_ADVANTAGES: CompetitiveAdvantage[] = [
  {
    key: 'intervention-intelligence',
    title: 'Intervention Intelligence',
    description:
      'Transforms attendance, grade, submission, integrity, and standards data into explainable intervention plans.',
    capabilityRoutes: [
      '/api/intelligence/risk',
      '/api/intelligence/interventions/recommend',
      '/api/intelligence/interventions/create',
    ],
    proofModules: [
      'lib/intelligence/risk-engine.ts',
      'lib/intelligence/intervention-engine.ts',
    ],
    moatType: 'workflow',
    productionRisk: 'medium',
    buildPriority: 'P0',
  },
  {
    key: 'context-grounded-ai-tutor',
    title: 'Context-Grounded AI Tutor',
    description:
      'Tutoring uses real course/assignment/content context instead of generic chat.',
    capabilityRoutes: ['/api/ai/tutor'],
    proofModules: [
      'app/api/ai/tutor/route.ts',
      'lib/ai/tutor-engine.ts',
      'lib/ai/tutor-context.ts',
    ],
    moatType: 'ai',
    productionRisk: 'medium',
    buildPriority: 'P0',
  },
  {
    key: 'governed-ai-agents',
    title: 'Governed AI Agents',
    description:
      'AI agents call approved tools, persist runs/tool calls, and default to assistive/recommend modes.',
    capabilityRoutes: ['/api/ai/agents/run', '/api/ai/agents/:runId'],
    proofModules: [
      'lib/ai/agent-registry.ts',
      'lib/ai/agent-orchestrator.ts',
      'lib/ai/agent-tools.ts',
    ],
    moatType: 'governance',
    productionRisk: 'medium',
    buildPriority: 'P1',
  },
  {
    key: 'standards-mastery-coaching',
    title: 'Standards Mastery Coaching',
    description:
      'Identifies standard-level mastery gaps from real assessments and recommends targeted practice instead of generic remediation.',
    capabilityRoutes: ['/api/intelligence/standards-mastery'],
    proofModules: ['lib/intelligence/standards-mastery-engine.ts'],
    moatType: 'data',
    productionRisk: 'low',
    buildPriority: 'P1',
  },
  {
    key: 'parent-communication-drafting',
    title: 'Safe Parent Communication Drafting',
    description:
      'Drafts teacher-reviewed parent messages grounded only in approved school facts, with provider provenance.',
    capabilityRoutes: ['/api/ai/parent-communication'],
    proofModules: ['lib/ai/parent-communication.ts'],
    moatType: 'ai',
    productionRisk: 'medium',
    buildPriority: 'P1',
  },
  {
    key: 'academic-integrity-baseline',
    title: 'Writing Baseline Integrity',
    description:
      'Uses multi-signal writing analysis and historical baselines with teacher review instead of unsupported AI detector claims.',
    capabilityRoutes: ['/api/integrity/reviews'],
    proofModules: [
      'prisma/schema.prisma',
      'lib/integrity/ai-detection.ts',
      'lib/integrity/plagiarism.ts',
    ],
    moatType: 'data',
    productionRisk: 'high',
    buildPriority: 'P1',
  },
];
