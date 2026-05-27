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

export interface MatchedSource {
  sourceType: 'student_submission' | 'web' | 'academic';
  sourceId?: string;       // submission id if student-to-student
  url?: string;
  title: string;
  matchPct: number;
  excerpts: MatchedExcerpt[];
}

export interface MatchedExcerpt {
  text: string;
  sourceText: string;
  similarity: number;   // 0–1
  startIndex: number;
  endIndex: number;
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
  similarityScore: number;           // 0–100 overall
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  matchedSources: MatchedSource[];
  highlightedText: Array<{ start: number; end: number; matchedSourceIndex: number; similarity: number }>;
  summary: string;
  engineVersion: string;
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
  }
  return shingles;
}

/**
 * Jaccard similarity between two shingle sets.
 */
function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  const intersection = new Set([...a].filter(x => b.has(x)));
  const union = new Set([...a, ...b]);
  return intersection.size / union.size;
}

/**
 * Find longest common subsequences of words (for excerpt matching).
 */
function findMatchedExcerpts(
  sourceText: string,
  targetText: string,
  minLength = 8,
): Array<{ sourceStart: number; targetStart: number; length: number; words: string[] }> {
  const sourceWords = normalizeText(sourceText).split(' ');
  const targetWords = normalizeText(targetText).split(' ');
  const matches: Array<{ sourceStart: number; targetStart: number; length: number; words: string[] }> = [];
  const usedTargetIndices = new Set<number>();

  for (let si = 0; si < sourceWords.length - minLength; si++) {
    for (let ti = 0; ti < targetWords.length - minLength; ti++) {
      if (usedTargetIndices.has(ti)) continue;

      let len = 0;
      while (
        si + len < sourceWords.length &&
        ti + len < targetWords.length &&
        sourceWords[si + len] === targetWords[ti + len]
      ) {
        len++;
      }

      if (len >= minLength) {
        matches.push({
          sourceStart: si,
          targetStart: ti,
          length: len,
          words: sourceWords.slice(si, si + len),
        });
        for (let k = ti; k < ti + len; k++) usedTargetIndices.add(k);
        si += len - 1;
        break;
      }
    }
  }

  return matches;
}

/**
 * Map word-level match back to character offsets in original text.
 */
function wordsToCharOffset(
  text: string,
  wordStart: number,
  wordLength: number,
): { start: number; end: number } | null {
  const normalWords = normalizeText(text).split(' ');
  const originalWords = text.split(/\s+/);

  if (wordStart >= originalWords.length) return null;

  let charOffset = 0;
  for (let i = 0; i < wordStart; i++) {
    charOffset = text.indexOf(originalWords[i], charOffset) + originalWords[i].length + 1;
  }

  const startOffset = text.indexOf(originalWords[wordStart], Math.max(0, charOffset - 2));
  if (startOffset === -1) return null;

  let endOffset = startOffset;
  for (let i = wordStart; i < Math.min(wordStart + wordLength, originalWords.length); i++) {
    const idx = text.indexOf(originalWords[i], endOffset);
    if (idx !== -1) endOffset = idx + originalWords[i].length;
  }

  return { start: startOffset, end: endOffset };
}

// ─── Student-to-Student Similarity ──────────────────────────────────────────

function checkAgainstSubmissions(
  targetText: string,
  submissions: PlagiarismCheckInput['previousSubmissionTexts'],
  targetSubmissionId: string,
): MatchedSource[] {
  if (!submissions || submissions.length === 0) return [];

  const targetShingles = shingleHash(targetText);
  const sources: MatchedSource[] = [];

  for (const sub of submissions) {
    if (sub.submissionId === targetSubmissionId) continue;

    const subShingles = shingleHash(sub.text);
    const similarity = jaccardSimilarity(targetShingles, subShingles);

    if (similarity < 0.08) continue;

    const rawMatches = findMatchedExcerpts(sub.text, targetText);
    const excerpts: MatchedExcerpt[] = rawMatches.slice(0, 5).map(m => {
      const offset = wordsToCharOffset(targetText, m.targetStart, m.length);
      return {
        text: m.words.join(' '),
        sourceText: m.words.join(' '),
        similarity: Math.min(1, (m.length / 10) * 0.9),
        startIndex: offset?.start ?? 0,
        endIndex: offset?.end ?? 0,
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
    }
  }
  return highlights;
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
}

function buildSummary(
  score: number,
  riskLevel: PlagiarismCheckResult['riskLevel'],
  sources: MatchedSource[],
): string {
  if (score < 15) {
    return `No significant similarity detected. The submission appears to be original work.`;
  }
  const sourceCount = sources.length;
  if (riskLevel === 'medium') {
    return `${score}% similarity detected across ${sourceCount} source(s). Some passages may warrant review, though partial matches can occur naturally with common topic vocabulary.`;
  }
  if (riskLevel === 'high') {
    return `${score}% similarity detected across ${sourceCount} source(s). Multiple passages show substantial overlap. Teacher review is recommended.`;
  }
  return `${score}% similarity detected — this is above the critical threshold. Immediate review against ${sourceCount} matched source(s) is strongly recommended before grading.`;
}
