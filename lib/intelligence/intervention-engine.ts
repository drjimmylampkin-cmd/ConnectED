import { db } from '@/lib/db';
import { computeStudentRisk, type RiskEngineOutput } from '@/lib/intelligence/risk-engine';
import { buildProvenance, type IntelligenceProvenance } from '@/lib/intelligence/provenance';

export type InterventionTier = 1 | 2 | 3;
export type InterventionType = 'academic' | 'behavioral' | 'attendance' | 'sel';
export type InterventionFrequency = 'daily' | '2x_week' | '3x_week' | 'weekly';

export interface InterventionEvidence {
  label: string;
  value: unknown;
  reason: string;
}

export interface InterventionRecommendation {
  studentId: string;
  tier: InterventionTier;
  type: InterventionType;
  area: string;
  name: string;
  description: string;
  frequency: InterventionFrequency;
  durationMinutes: number;
  evidence: InterventionEvidence[];
  confidence: number;
}

export interface InterventionRecommendationResult {
  risk: RiskEngineOutput;
  recommendations: InterventionRecommendation[];
  provenance: IntelligenceProvenance;
}

function interventionTier(score: number): InterventionTier {
  if (score >= 0.85) return 3;
  if (score >= 0.65) return 2;
  return 1;
}

export async function recommendStudentInterventions(input: {
  schoolId: string;
  studentId: string;
  computedBy: string;
}): Promise<InterventionRecommendationResult> {
  const risk = await computeStudentRisk({
    schoolId: input.schoolId,
    studentId: input.studentId,
    computedBy: input.computedBy,
  });

  const recommendations: InterventionRecommendation[] = [];
  const tier = interventionTier(risk.score);

  if (risk.factors.attendance >= 0.25) {
    recommendations.push({
      studentId: input.studentId,
      tier,
      type: 'attendance',
      area: 'attendance',
      name: 'Attendance Check-In Plan',
      description:
        'Weekly attendance check-in with counselor or advisor, including barrier identification and family contact when appropriate.',
      frequency: risk.score >= 0.85 ? '3x_week' : 'weekly',
      durationMinutes: 15,
      evidence: [
        {
          label: 'Attendance Risk',
          value: risk.factors.attendance,
          reason: 'Attendance signal is materially contributing to overall risk.',
        },
      ],
      confidence: 0.9,
    });
  }

  if (risk.factors.grades >= 0.25 || risk.factors.submissions >= 0.25) {
    recommendations.push({
      studentId: input.studentId,
      tier,
      type: 'academic',
      area: 'coursework',
      name: 'Missing Work Recovery Plan',
      description:
        'Prioritize missing and late submissions, schedule targeted tutoring, and monitor weekly completion progress.',
      frequency: risk.score >= 0.85 ? '3x_week' : '2x_week',
      durationMinutes: 30,
      evidence: [
        {
          label: 'Grades Risk',
          value: risk.factors.grades,
          reason: 'Grade performance is below target.',
        },
        {
          label: 'Submission Risk',
          value: risk.factors.submissions,
          reason: 'Missing/late work is contributing to risk.',
        },
      ],
      confidence: 0.92,
    });
  }

  if (risk.factors.integrity >= 0.2) {
    recommendations.push({
      studentId: input.studentId,
      tier,
      type: 'academic',
      area: 'academic_integrity',
      name: 'Academic Integrity Coaching',
      description:
        'Provide writing process coaching, citation support, and teacher conference before punitive escalation.',
      frequency: 'weekly',
      durationMinutes: 30,
      evidence: [
        {
          label: 'Integrity Risk',
          value: risk.factors.integrity,
          reason: 'Integrity signal indicates need for coaching and review.',
        },
      ],
      confidence: 0.84,
    });
  }

  if (risk.factors.engagement >= 0.5) {
    recommendations.push({
      studentId: input.studentId,
      tier,
      type: 'sel',
      area: 'engagement',
      name: 'Engagement Re-Entry Plan',
      description:
        'Schedule advisor check-ins, identify barriers to engagement, and connect student with SEL or counselor support.',
      frequency: 'weekly',
      durationMinutes: 20,
      evidence: [
        {
          label: 'Engagement Risk',
          value: risk.factors.engagement,
          reason: 'Low platform engagement indicates disengagement risk.',
        },
      ],
      confidence: 0.78,
    });
  }

  return {
    risk,
    recommendations,
    provenance: buildProvenance({
      sourceType: 'deterministic_engine',
      engine: 'intervention-recommendation-engine',
      evidenceCount: recommendations.reduce((sum, r) => sum + r.evidence.length, 0),
    }),
  };
}

export async function createInterventionFromRecommendation(input: {
  schoolId: string;
  studentId: string;
  assignedBy: string;
  recommendation: InterventionRecommendation;
}) {
  return db.intervention.create({
    data: {
      schoolId: input.schoolId,
      studentId: input.studentId,
      assignedBy: input.assignedBy,
      tier: input.recommendation.tier,
      type: input.recommendation.type,
      name: input.recommendation.name,
      description: input.recommendation.description,
      area: input.recommendation.area,
      frequency: input.recommendation.frequency,
      durationMinutes: input.recommendation.durationMinutes,
      startDate: new Date(),
      status: 'active',
      goalDescription: `Reduce risk through ${input.recommendation.name}.`,
    },
  });
}
