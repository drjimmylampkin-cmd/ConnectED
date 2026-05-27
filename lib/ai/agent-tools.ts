import { runAcademicIntelligenceEngine } from '@/lib/intelligence/academic-engine';
import { runBusinessIntelligenceEngine } from '@/lib/intelligence/business-engine';
import { rankRecommendations } from '@/lib/intelligence/recommendation-engine';
import { computeStudentRisk } from '@/lib/intelligence/risk-engine';
import type { Insight } from '@/lib/intelligence/insight-types';

export interface AgentToolInput {
  toolName: string;
  schoolId: string;
  userId: string;
  payload: Record<string, unknown>;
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

    case 'recommendation_engine': {
      const insights = Array.isArray(input.payload.insights) ? (input.payload.insights as Insight[]) : [];
      return rankRecommendations({ insights });
    }

    default:
      throw new Error(`Unknown or unsupported agent tool: ${input.toolName}`);
  }
}
