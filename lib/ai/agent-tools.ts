import { runAcademicIntelligenceEngine } from '@/lib/intelligence/academic-engine';
import { runBusinessIntelligenceEngine } from '@/lib/intelligence/business-engine';
import { rankRecommendations } from '@/lib/intelligence/recommendation-engine';
import { computeStudentRisk } from '@/lib/intelligence/risk-engine';
import { recommendStudentInterventions } from '@/lib/intelligence/intervention-engine';
import { analyzeStandardsMastery } from '@/lib/intelligence/standards-mastery-engine';
import {
  draftParentCommunication,
  type ParentCommunicationPurpose,
} from '@/lib/ai/parent-communication';
import type { Insight } from '@/lib/intelligence/insight-types';

export interface AgentToolInput {
  toolName: string;
  schoolId: string;
  userId: string;
  payload: Record<string, unknown>;
}

const PARENT_PURPOSES: ReadonlySet<ParentCommunicationPurpose> = new Set([
  'attendance',
  'missing_work',
  'risk',
  'integrity',
  'positive_update',
]);

function coercePurpose(value: unknown): ParentCommunicationPurpose {
  return typeof value === 'string' && PARENT_PURPOSES.has(value as ParentCommunicationPurpose)
    ? (value as ParentCommunicationPurpose)
    : 'risk';
}

export async function runAgentTool(input: AgentToolInput): Promise<unknown> {
  switch (input.toolName) {
    case 'academic_intelligence':
      return runAcademicIntelligenceEngine({
        schoolId: input.schoolId,
        studentId: typeof input.payload.studentId === 'string' ? input.payload.studentId : undefined,
        courseId: typeof input.payload.courseId === 'string' ? input.payload.courseId : undefined,
      });

    case 'business_intelligence':
      return runBusinessIntelligenceEngine({ schoolId: input.schoolId });

    case 'risk_engine': {
      if (typeof input.payload.studentId !== 'string') {
        throw new Error('risk_engine requires studentId');
      }
      return computeStudentRisk({
        schoolId: input.schoolId,
        studentId: input.payload.studentId,
        computedBy: input.userId,
      });
    }

    case 'intervention_recommendations': {
      if (typeof input.payload.studentId !== 'string') {
        throw new Error('intervention_recommendations requires studentId');
      }
      return recommendStudentInterventions({
        schoolId: input.schoolId,
        studentId: input.payload.studentId,
        computedBy: input.userId,
      });
    }

    case 'standards_mastery':
      return analyzeStandardsMastery({
        schoolId: input.schoolId,
        studentId:
          typeof input.payload.studentId === 'string' ? input.payload.studentId : undefined,
        courseId:
          typeof input.payload.courseId === 'string' ? input.payload.courseId : undefined,
      });

    case 'parent_communication_draft': {
      if (typeof input.payload.studentId !== 'string') {
        throw new Error('parent_communication_draft requires studentId');
      }
      return draftParentCommunication({
        schoolId: input.schoolId,
        teacherId: input.userId,
        studentId: input.payload.studentId,
        purpose: coercePurpose(input.payload.purpose),
      });
    }

    case 'recommendation_engine': {
      const insights = Array.isArray(input.payload.insights) ? (input.payload.insights as Insight[]) : [];
      return rankRecommendations({ insights });
    }

    default:
      throw new Error(`Unknown or unsupported agent tool: ${input.toolName}`);
  }
}
