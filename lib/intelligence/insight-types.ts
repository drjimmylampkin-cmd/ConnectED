import type { IntelligenceProvenance } from './provenance';

export type Severity = 'info' | 'warning' | 'critical';

export interface EvidenceItem {
  id: string;
  type: string;
  label: string;
  value: unknown;
  weight?: number;
  source?: string;
}

export interface InsightAction {
  label: string;
  actionType: 'review' | 'message' | 'intervention' | 'schedule' | 'export' | 'configure';
  priority: 'low' | 'medium' | 'high';
  payload?: Record<string, unknown>;
}

export interface Insight {
  type: string;
  title: string;
  summary: string;
  severity: Severity;
  confidence: number;
  subjectType?: string;
  subjectId?: string;
  evidence: EvidenceItem[];
  recommendedActions: InsightAction[];
}

export interface EngineResult<TMetrics> {
  metrics: TMetrics;
  insights: Insight[];
  provenance: IntelligenceProvenance;
}
