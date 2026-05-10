export interface MatchedExcerpt {
  text: string;
  sourceText?: string;
  similarity: number;
  startIndex: number;
  endIndex: number;
}

export interface MatchedSource {
  sourceType: 'web' | 'academic' | 'student_submission' | 'publication' | 'other';
  sourceId?: string;
  url?: string;
  title: string;
  matchPct: number;
  excerpts: MatchedExcerpt[];
}

export interface PlagiarismCheckInput {
  text: string;
  submissionId: string;
  studentId: string;
  schoolId: string;
  courseId: string;
  assignmentId: string;
}

export interface PlagiarismCheckResult {
  submissionId: string;
  similarityScore: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  matchedSources: MatchedSource[];
  highlightedText: Array<{ start: number; end: number; matchedSourceIndex: number; similarity: number }>;
  summary: string;
  engineVersion: string;
  provider: string;
}

export class PlagiarismProviderUnavailableError extends Error {
  readonly statusCode = 503;
  constructor(message = 'Plagiarism provider is not configured') {
    super(message);
    this.name = 'PlagiarismProviderUnavailableError';
  }
}

interface PlagiarismProvider {
  name: string;
  check(input: PlagiarismCheckInput): Promise<PlagiarismCheckResult>;
}

function riskLevel(score: number): PlagiarismCheckResult['riskLevel'] {
  if (score >= 80) return 'critical';
  if (score >= 50) return 'high';
  if (score >= 25) return 'medium';
  return 'low';
}

class TurnitinProvider implements PlagiarismProvider {
  name = 'turnitin';
  constructor(private readonly apiKey: string, private readonly baseUrl: string) {}

  async check(input: PlagiarismCheckInput): Promise<PlagiarismCheckResult> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), Number(process.env.PLAGIARISM_TIMEOUT_MS ?? 20000));
    try {
      const response = await fetch(`${this.baseUrl.replace(/\/$/, '')}/similarity/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.apiKey}` },
        body: JSON.stringify({
          submissionId: input.submissionId,
          assignmentId: input.assignmentId,
          studentId: input.studentId,
          text: input.text,
        }),
        signal: controller.signal,
      });
      if (!response.ok) throw new PlagiarismProviderUnavailableError(`Turnitin provider returned ${response.status}`);
      const data = await response.json() as {
        similarityScore: number;
        matchedSources?: MatchedSource[];
        highlightedText?: Array<{ start: number; end: number; matchedSourceIndex: number; similarity: number }>;
        reportUrl?: string;
      };
      const similarityScore = Math.max(0, Math.min(100, Number(data.similarityScore)));
      return {
        submissionId: input.submissionId,
        similarityScore,
        riskLevel: riskLevel(similarityScore),
        matchedSources: data.matchedSources ?? [],
        highlightedText: data.highlightedText ?? [],
        summary: `Similarity score returned by ${this.name}. Teacher review required before any academic integrity decision.`,
        engineVersion: 'turnitin-adapter-v1',
        provider: this.name,
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}

function configuredProvider(): PlagiarismProvider {
  if (process.env.TURNITIN_API_KEY && process.env.TURNITIN_BASE_URL) {
    return new TurnitinProvider(process.env.TURNITIN_API_KEY, process.env.TURNITIN_BASE_URL);
  }
  throw new PlagiarismProviderUnavailableError('Configure TURNITIN_API_KEY and TURNITIN_BASE_URL, or another plagiarism provider adapter, before running plagiarism checks.');
}

export async function checkForPlagiarism(input: PlagiarismCheckInput): Promise<PlagiarismCheckResult> {
  return configuredProvider().check(input);
}
