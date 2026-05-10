/**
 * Plagiarism Detection Engine
 *
 * Performs document similarity analysis against other submissions in the
 * same school/course/assignment, using 5-gram word shingles + Jaccard
 * similarity, plus an 8-word longest-common-substring scan to extract
 * matched excerpts.
 *
 * Web/academic similarity is intentionally NOT performed here. A previous
 * version asked Claude to "judge" web plagiarism by intuition; without
 * live web access, the model fabricates source titles and confidence
 * scores. Those fabrications were being persisted to plagiarismReport
 * JSON. To add a real web check, integrate Copyleaks, Originality.ai,
 * or Turnitin via /lib/integrations and write a separate `checkWithExternalAPI`
 * function that returns verifiable URLs.
 */

// ─── Types ───────────────────────────────────────────────────────────────────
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

// ─── Constants ───────────────────────────────────────────────────────────────

const ENGINE_VERSION = '2.0.0';

// ─── Text Processing ─────────────────────────────────────────────────────────

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function shingleHash(text: string, shingleSize = 5): Set<string> {
  const words = normalizeText(text).split(' ');
  const shingles = new Set<string>();
  for (let i = 0; i <= words.length - shingleSize; i++) {
    shingles.add(words.slice(i, i + shingleSize).join(' '));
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
    });

    sources.push({
      sourceType: 'student_submission',
      sourceId: sub.submissionId,
      title: `Student submission (ID: ${sub.submissionId.slice(0, 8)}...)`,
      matchPct: Math.round(similarity * 100),
      excerpts,
    });
  }

  return sources.sort((a, b) => b.matchPct - a.matchPct).slice(0, 5);
}

// ─── Composite Score ─────────────────────────────────────────────────────────

function computeOverallScore(studentSources: MatchedSource[]): number {
  if (studentSources.length === 0) return 0;
  return Math.min(100, Math.round(Math.max(...studentSources.map(s => s.matchPct))));
}

function deriveRiskLevel(score: number): PlagiarismCheckResult['riskLevel'] {
  if (score >= 40) return 'critical';
  if (score >= 25) return 'high';
  if (score >= 15) return 'medium';
  return 'low';
}

function buildHighlights(
  text: string,
  sources: MatchedSource[],
): PlagiarismCheckResult['highlightedText'] {
  const highlights: PlagiarismCheckResult['highlightedText'] = [];
  for (let si = 0; si < sources.length; si++) {
    for (const excerpt of sources[si].excerpts) {
      if (excerpt.startIndex > 0 && excerpt.endIndex > excerpt.startIndex) {
        highlights.push({
          start: excerpt.startIndex,
          end: excerpt.endIndex,
          matchedSourceIndex: si,
          similarity: excerpt.similarity,
        });
      }
    } finally {
      clearTimeout(timeout);
    }
  }
}

// ─── Public API ──────────────────────────────────────────────────────────────

export async function checkForPlagiarism(
  input: PlagiarismCheckInput,
): Promise<PlagiarismCheckResult> {
  const studentSources = checkAgainstSubmissions(
    input.text,
    input.previousSubmissionTexts,
    input.submissionId,
  );

  const similarityScore = computeOverallScore(studentSources);
  const riskLevel = deriveRiskLevel(similarityScore);
  const highlights = buildHighlights(input.text, studentSources);
  const summary = buildSummary(similarityScore, riskLevel, studentSources);

  return {
    similarityScore,
    riskLevel,
    matchedSources: studentSources,
    highlightedText: highlights,
    summary,
    engineVersion: ENGINE_VERSION,
  };
function configuredProvider(): PlagiarismProvider {
  if (process.env.TURNITIN_API_KEY && process.env.TURNITIN_BASE_URL) {
    return new TurnitinProvider(process.env.TURNITIN_API_KEY, process.env.TURNITIN_BASE_URL);
  }
  throw new PlagiarismProviderUnavailableError('Configure TURNITIN_API_KEY and TURNITIN_BASE_URL, or another plagiarism provider adapter, before running plagiarism checks.');
}

export async function checkForPlagiarism(input: PlagiarismCheckInput): Promise<PlagiarismCheckResult> {
  return configuredProvider().check(input);
}
