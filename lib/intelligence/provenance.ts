export type IntelligenceSourceType =
  | 'prisma'
  | 'deterministic_engine'
  | 'llm'
  | 'queue_worker'
  | 'manual';

export interface IntelligenceProvenance {
  sourceType: IntelligenceSourceType;
  generatedAt: string;
  engine: string;
  engineVersion: string;
  provider?: string;
  model?: string;
  demoMode: boolean;
  degraded: boolean;
  evidenceCount: number;
  warnings: string[];
}

export function buildProvenance(input: {
  sourceType: IntelligenceSourceType;
  engine: string;
  engineVersion?: string;
  provider?: string;
  model?: string;
  evidenceCount?: number;
  warnings?: string[];
  degraded?: boolean;
}): IntelligenceProvenance {
  return {
    sourceType: input.sourceType,
    generatedAt: new Date().toISOString(),
    engine: input.engine,
    engineVersion: input.engineVersion ?? '1.0.0',
    provider: input.provider,
    model: input.model,
    demoMode: process.env.NEXT_PUBLIC_DEMO_MODE === 'true',
    degraded: input.degraded ?? false,
    evidenceCount: input.evidenceCount ?? 0,
    warnings: input.warnings ?? [],
  };
}
