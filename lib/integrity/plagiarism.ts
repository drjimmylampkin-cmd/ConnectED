/**
 * Plagiarism Detection Engine
 *
 * Performs document similarity analysis against other submissions in the
 * same school/course/assignment, using 5-gram word shingles + Jaccard
 * similarity, plus an 8-word longest-common-substring scan to extract
 * matched excerpts.
 *
 * Web/academic similarity is intentionally NOT performed by the local
 * engine. To add a real web check, configure TURNITIN_API_KEY and
 * TURNITIN_BASE_URL — the route will dispatch the request to the
 * configured provider via lib/integrations.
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
  previousSubmissionTexts?: Array<{ submissionId: string; studentId: string; text: string }>;
}

export interface PlagiarismCheckResult {
  submissionId?: string;
  similarityScore: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  matchedSources: MatchedSource[];
  highlightedText: Array<{ start: number; end: number; matchedSourceIndex: number; similarity: number }>;
  summary: string;
  engineVersion: string;
  provider?: string;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const ENGINE_VERSION = '2.0.0';
const SHINGLE_SIZE = 5;
const LCS_WINDOW = 8;

// ─── Text Processing ─────────────────────────────────────────────────────────

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function shingleHash(text: string, shingleSize = SHINGLE_SIZE): Set<string> {
  const words = normalizeText(text).split(' ');
  const shingles = new Set<string>();
  for (let i = 0; i <= words.length - shingleSize; i++) {
    shingles.add(words.slice(i, i + shingleSize).join(' '));
  }
  return shingles;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersect = 0;
  for (const s of a) if (b.has(s)) intersect++;
  const union = a.size + b.size - intersect;
  return union === 0 ? 0 : intersect / union;
}

function findLcsExcerpts(textA: string, textB: string): MatchedExcerpt[] {
  const wordsA = textA.split(/\s+/);
  const wordsB = textB.split(/\s+/);
  const normB = new Set(
    Array.from({ length: Math.max(0, wordsB.length - LCS_WINDOW + 1) }, (_, i) =>
      wordsB.slice(i, i + LCS_WINDOW).join(' ').toLowerCase(),
    ),
  );
  const excerpts: MatchedExcerpt[] = [];
  let charPos = 0;
  for (let i = 0; i <= wordsA.length - LCS_WINDOW; i++) {
    const chunk = wordsA.slice(i, i + LCS_WINDOW).join(' ');
    const chunkLen = chunk.length;
    if (normB.has(chunk.toLowerCase())) {
      excerpts.push({
        text: chunk,
        similarity: 1,
        startIndex: charPos,
        endIndex: charPos + chunkLen,
      });
    }
    charPos += wordsA[i].length + 1;
  }
  return excerpts.slice(0, 5);
}

// ─── Submission-to-submission similarity ─────────────────────────────────────

function checkAgainstSubmissions(
  text: string,
  previous: Array<{ submissionId: string; studentId: string; text: string }> = [],
  ownSubmissionId: string,
): MatchedSource[] {
  const sources: MatchedSource[] = [];
  if (previous.length === 0) return sources;

  const target = shingleHash(text);

  for (const sub of previous) {
    if (sub.submissionId === ownSubmissionId) continue;
    const other = shingleHash(sub.text);
    const similarity = jaccard(target, other);
    if (similarity < 0.1) continue;

    const excerpts = findLcsExcerpts(text, sub.text);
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
  _text: string,
  sources: MatchedSource[],
): PlagiarismCheckResult['highlightedText'] {
  const highlights: PlagiarismCheckResult['highlightedText'] = [];
  for (let si = 0; si < sources.length; si++) {
    for (const excerpt of sources[si].excerpts) {
      if (excerpt.startIndex >= 0 && excerpt.endIndex > excerpt.startIndex) {
        highlights.push({
          start: excerpt.startIndex,
          end: excerpt.endIndex,
          matchedSourceIndex: si,
          similarity: excerpt.similarity,
        });
      }
    }
  }
  return highlights;
}

function buildSummary(
  score: number,
  risk: PlagiarismCheckResult['riskLevel'],
  sources: MatchedSource[],
): string {
  if (sources.length === 0) {
    return 'No significant overlap with peer submissions detected.';
  }
  return `Similarity score ${score}% (${risk}). Found overlap with ${sources.length} peer submission${sources.length === 1 ? '' : 's'}. Teacher review recommended before any integrity decision.`;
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
    submissionId: input.submissionId,
    similarityScore,
    riskLevel,
    matchedSources: studentSources,
    highlightedText: highlights,
    summary,
    engineVersion: ENGINE_VERSION,
    provider: 'internal-shingle-v2',
  };
}
