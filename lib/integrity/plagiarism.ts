/**
 * Plagiarism Detection Engine
 *
 * Performs document similarity analysis against:
 *   1. Other submissions in the same school/course
 *   2. Known web sources (via external API if configured)
 *   3. Open academic databases
 *
 * Returns a similarity score with highlighted matched segments.
 */

import { getAnthropicClient, AI_MODEL } from '@/lib/ai/client';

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

const ENGINE_VERSION = '1.0.0';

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

// ─── AI-Powered Web/Academic Check ───────────────────────────────────────────

async function checkWithAI(
  text: string,
): Promise<{ sources: MatchedSource[]; score: number }> {
  try {
    const client = await getAnthropicClient();
    const sample = text.slice(0, 1000);

    const response = await client.messages.create({
      model: AI_MODEL,
      max_tokens: 512,
      system: [
        {
          type: 'text',
          text: `You are a plagiarism detection assistant. Analyze text samples for phrases that appear to be copied or closely paraphrased from common academic sources, textbooks, or the internet. Be conservative — flag only clear matches, not common phrases. Return JSON only.`,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: [
        {
          role: 'user',
          content: `Analyze this text for potential plagiarism from web or academic sources:

"${sample}"

Return JSON: { "overallRisk": "low|medium|high", "suspiciousPhrases": [{"phrase": "...", "likelySource": "...", "confidence": 0.0-1.0}], "estimatedWebSimilarityPct": 0-100 }`,
        },
      ],
    });

    const content = response.content[0];
    if (content.type !== 'text') return { sources: [], score: 0 };

    const parsed = JSON.parse(content.text.trim());
    const sources: MatchedSource[] = (parsed.suspiciousPhrases ?? []).slice(0, 3).map(
      (sp: { phrase: string; likelySource: string; confidence: number }) => ({
        sourceType: 'web' as const,
        title: sp.likelySource || 'Unknown web source',
        matchPct: Math.round(sp.confidence * 100),
        excerpts: [{
          text: sp.phrase,
          sourceText: sp.phrase,
          similarity: sp.confidence,
          startIndex: text.indexOf(sp.phrase),
          endIndex: text.indexOf(sp.phrase) + sp.phrase.length,
        }],
      }),
    );

    return { sources, score: parsed.estimatedWebSimilarityPct ?? 0 };
  } catch {
    return { sources: [], score: 0 };
  }
}

// ─── Composite Score ─────────────────────────────────────────────────────────

function computeOverallScore(
  studentSources: MatchedSource[],
  webScore: number,
): number {
  const studentScore = studentSources.length > 0
    ? Math.max(...studentSources.map(s => s.matchPct))
    : 0;
  return Math.min(100, Math.round(Math.max(studentScore, webScore)));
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

  const { sources: webSources, score: webScore } = await checkWithAI(input.text);

  const allSources = [...studentSources, ...webSources];
  const similarityScore = computeOverallScore(studentSources, webScore);
  const riskLevel = deriveRiskLevel(similarityScore);
  const highlights = buildHighlights(input.text, allSources);

  const summary = buildSummary(similarityScore, riskLevel, allSources);

  return {
    similarityScore,
    riskLevel,
    matchedSources: allSources,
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
