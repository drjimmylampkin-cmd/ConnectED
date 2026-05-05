/**
 * AI Detection Engine — multi-signal probabilistic analysis.
 *
 * Combines six independent signals to produce a composite AI probability score.
 * Results are ALWAYS presented as probabilistic estimates, never definitive verdicts.
 * False-positive mitigation is built in at every layer.
 *
 * Signals:
 *   1. Perplexity proxy        — AI text has lower perplexity (predictable word choice)
 *   2. Burstiness index        — Human text has more variance in sentence complexity
 *   3. Stylometric consistency — AI text has unnaturally uniform style
 *   4. Vocabulary richness     — Type-Token Ratio analysis
 *   5. Sentence length variance — AI text tends toward uniform sentence lengths
 *   6. Writing history drift   — Deviation from student's established baseline
 */

import crypto from 'crypto';
import { getAnthropicClient, AI_MODEL, MAX_TOKENS } from '@/lib/ai/client';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface AIDetectionInput {
  text: string;
  studentId: string;
  schoolId: string;
  submissionId?: string;
  discussionReplyId?: string;
  baseline?: StudentWritingBaseline | null;
}

export interface StudentWritingBaseline {
  avgSentenceLength: number;
  sentenceLengthStdDev: number;
  avgWordLength: number;
  wordLengthStdDev: number;   // EMA of within-submission word-length std dev
  typeTokenRatio: number;
  ttrStdDev: number;          // EMA of |ttr − baseline.ttr| across submissions
  avgPerplexity: number;
  burstinessIndex: number;
  submissionCount: number;
}

export interface FlaggedExcerpt {
  text: string;
  start: number;
  end: number;
  score: number;        // 0–1 AI likelihood for this excerpt
  reason: string;
}

export interface AIDetectionResult {
  textHash: string;
  textLength: number;
  aiProbability: number;                // 0–100
  confidenceLevel: 'low' | 'medium' | 'high';
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  signals: {
    perplexityScore: number;            // 0–1 (1 = very AI-like)
    burstinessScore: number;            // 0–1 (1 = very AI-like)
    stylometricScore: number;           // 0–1
    vocabularyRichnessScore: number;    // 0–1
    sentenceLengthVariance: number;     // 0–1
    writingHistoryDeviation: number;    // 0–1
  };
  flaggedExcerpts: FlaggedExcerpt[];
  explanation: string;
  recommendations: string[];
  engineVersion: string;
  insufficientTextWarning: boolean;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const ENGINE_VERSION = '1.0.0';
const MIN_WORDS_FOR_RELIABLE_ANALYSIS = 50;
const MIN_WORDS_FOR_ANALYSIS = 20;

// Signal weights (must sum to 1.0)
const SIGNAL_WEIGHTS = {
  perplexity:          0.25,
  burstiness:          0.20,
  stylometric:         0.15,
  vocabularyRichness:  0.15,
  sentenceLengthVar:   0.10,
  writingHistory:      0.15,
};

// ─── Text Utilities ──────────────────────────────────────────────────────────

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 0);
}

function getSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z])/)
    .map(s => s.trim())
    .filter(s => s.length > 5);
}

function mean(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function stdDev(nums: number[]): number {
  if (nums.length < 2) return 0;
  const m = mean(nums);
  const variance = nums.reduce((sum, n) => sum + Math.pow(n - m, 2), 0) / nums.length;
  return Math.sqrt(variance);
}

function clamp(value: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, value));
}

// ─── Signal 1: Perplexity Proxy ──────────────────────────────────────────────
// Uses bigram/trigram predictability as a lightweight perplexity proxy.
// High predictability → lower perplexity → more AI-like.

function computePerplexityProxy(words: string[]): number {
  if (words.length < 10) return 0.5;

  const bigrams = new Map<string, number>();
  const unigrams = new Map<string, number>();

  for (let i = 0; i < words.length - 1; i++) {
    const unigram = words[i];
    const bigram = `${words[i]}_${words[i + 1]}`;
    unigrams.set(unigram, (unigrams.get(unigram) ?? 0) + 1);
    bigrams.set(bigram, (bigrams.get(bigram) ?? 0) + 1);
  }

  // Compute conditional probabilities
  const logProbs: number[] = [];
  for (let i = 0; i < words.length - 1; i++) {
    const unigram = words[i];
    const bigram = `${words[i]}_${words[i + 1]}`;
    const uniCount = unigrams.get(unigram) ?? 1;
    const biCount = bigrams.get(bigram) ?? 0;
    // Laplace smoothing
    const prob = (biCount + 1) / (uniCount + unigrams.size);
    logProbs.push(Math.log(prob));
  }

  const avgLogProb = mean(logProbs);
  // Higher (less negative) avgLogProb = more predictable = more AI-like
  // Normalize: typical range -5 to -1
  const normalized = clamp((-avgLogProb - 1) / 4, 0, 1);
  // Invert: high predictability = high score
  return clamp(1 - normalized);
}

// ─── Signal 2: Burstiness Index ──────────────────────────────────────────────
// Human writing is "bursty" — alternates complex and simple sentences.
// AI writing has more uniform complexity.

function computeBurstiness(sentences: string[]): number {
  if (sentences.length < 4) return 0.5;

  const lengths = sentences.map(s => s.split(/\s+/).length);
  const m = mean(lengths);
  const sd = stdDev(lengths);

  if (m === 0) return 0.5;
  const cv = sd / m; // coefficient of variation

  // High CV = bursty = human-like. Low CV = uniform = AI-like.
  // Typical human CV: 0.4–0.8. AI CV: 0.1–0.3.
  const humanLikeness = clamp(cv / 0.6);
  return clamp(1 - humanLikeness); // high score = AI-like
}

// ─── Signal 3: Stylometric Consistency ───────────────────────────────────────
// Measures if style is unnaturally uniform across paragraphs.

function computeStylometric(text: string): number {
  const paragraphs = text.split(/\n{2,}/).filter(p => p.trim().split(/\s+/).length > 10);
  if (paragraphs.length < 2) return 0.5;

  // Compute word length mean per paragraph
  const paraMetrics = paragraphs.map(p => {
    const words = tokenize(p);
    const avgWordLen = words.length > 0
      ? mean(words.map(w => w.length))
      : 0;
    const sentenceLens = getSentences(p).map(s => s.split(/\s+/).length);
    return { avgWordLen, avgSentLen: mean(sentenceLens) };
  });

  const wordLenStdDev = stdDev(paraMetrics.map(m => m.avgWordLen));
  const sentLenStdDev = stdDev(paraMetrics.map(m => m.avgSentLen));

  // Very low cross-paragraph variance suggests AI uniformity
  // Typical human std dev of paragraph word lengths: 0.3–0.8
  const wordLenConsistency = clamp(1 - wordLenStdDev / 0.5);
  const sentLenConsistency = clamp(1 - sentLenStdDev / 3);

  return clamp((wordLenConsistency + sentLenConsistency) / 2);
}

// ─── Signal 4: Vocabulary Richness (TTR) ─────────────────────────────────────
// AI text often has a higher but unnaturally consistent TTR.

function computeVocabularyRichness(words: string[]): number {
  if (words.length < 20) return 0.5;

  // Compute TTR in rolling windows to detect unnatural consistency
  const windowSize = 50;
  const ttrs: number[] = [];

  for (let i = 0; i <= words.length - windowSize; i += Math.floor(windowSize / 2)) {
    const window = words.slice(i, i + windowSize);
    const unique = new Set(window).size;
    ttrs.push(unique / window.length);
  }

  if (ttrs.length < 2) return 0.5;

  // AI text has high but unnaturally consistent TTR
  const avgTtr = mean(ttrs);
  const ttrVariance = stdDev(ttrs);

  // High TTR + low variance = more AI-like
  const highTtrScore = clamp((avgTtr - 0.5) / 0.3);
  const lowVarianceScore = clamp(1 - ttrVariance / 0.1);

  return clamp((highTtrScore * 0.4 + lowVarianceScore * 0.6));
}

// ─── Signal 5: Sentence Length Variance ──────────────────────────────────────

function computeSentenceLengthVariance(sentences: string[]): number {
  if (sentences.length < 5) return 0.5;

  const lengths = sentences.map(s => s.split(/\s+/).length);
  const sd = stdDev(lengths);

  // Very low std dev = uniform = more AI-like
  // Typical human std dev: 5–15 words
  const aiLikeness = clamp(1 - sd / 8);
  return aiLikeness;
}

// ─── Signal 6: Writing History Deviation ─────────────────────────────────────

function computeHistoryDeviation(
  words: string[],
  sentences: string[],
  baseline: StudentWritingBaseline | null,
): number {
  if (!baseline || baseline.submissionCount < 3) return 0.5;

  const currentAvgSentLen = mean(sentences.map(s => s.split(/\s+/).length));
  const currentAvgWordLen = mean(words.map(w => w.length));
  const currentTtr = new Set(words).size / Math.max(words.length, 1);

  // Z-score deviations from baseline
  const sentLenDeviation = Math.abs(currentAvgSentLen - baseline.avgSentenceLength) /
    Math.max(baseline.sentenceLengthStdDev, 1);
  const wordLenDeviation = Math.abs(currentAvgWordLen - baseline.avgWordLength) /
    Math.max(baseline.wordLengthStdDev, 0.2);
  const ttrDeviation = Math.abs(currentTtr - baseline.typeTokenRatio) /
    Math.max(baseline.ttrStdDev, 0.02);

  // Average z-score normalized to 0–1
  const avgDeviation = (sentLenDeviation + wordLenDeviation + ttrDeviation) / 3;
  return clamp(avgDeviation / 3); // z-score > 3 = very unusual
}

// ─── Composite Scoring ───────────────────────────────────────────────────────

function computeCompositeScore(signals: AIDetectionResult['signals']): number {
  return (
    signals.perplexityScore      * SIGNAL_WEIGHTS.perplexity +
    signals.burstinessScore      * SIGNAL_WEIGHTS.burstiness +
    signals.stylometricScore     * SIGNAL_WEIGHTS.stylometric +
    signals.vocabularyRichnessScore * SIGNAL_WEIGHTS.vocabularyRichness +
    signals.sentenceLengthVariance  * SIGNAL_WEIGHTS.sentenceLengthVar +
    signals.writingHistoryDeviation * SIGNAL_WEIGHTS.writingHistory
  );
}

function deriveRiskLevel(prob: number, confidence: string): AIDetectionResult['riskLevel'] {
  if (prob >= 85) return 'critical';
  if (prob >= 65) return 'high';
  if (prob >= 40) return 'medium';
  return 'low';
}

function deriveConfidence(wordCount: number, hasBaseline: boolean): AIDetectionResult['confidenceLevel'] {
  if (wordCount >= MIN_WORDS_FOR_RELIABLE_ANALYSIS && hasBaseline) return 'high';
  if (wordCount >= MIN_WORDS_FOR_RELIABLE_ANALYSIS || hasBaseline) return 'medium';
  return 'low';
}

// ─── Flagged Excerpt Extraction ───────────────────────────────────────────────

function extractFlaggedExcerpts(text: string, sentences: string[], aiProbability: number): FlaggedExcerpt[] {
  if (aiProbability < 40) return [];

  const excerpts: FlaggedExcerpt[] = [];
  let offset = 0;

  for (const sentence of sentences) {
    const start = text.indexOf(sentence, offset);
    if (start === -1) continue;
    const end = start + sentence.length;
    offset = end;

    const words = sentence.split(/\s+/);
    const sentenceScore = computePerplexityProxy(words.map(w => w.toLowerCase()));

    if (sentenceScore > 0.65) {
      let reason = 'Unusually predictable word choice';
      if (words.length < 8 || words.length > 30) {
        reason = 'Atypical sentence structure for this student';
      }
      excerpts.push({
        text: sentence.length > 200 ? sentence.slice(0, 200) + '...' : sentence,
        start,
        end,
        score: sentenceScore,
        reason,
      });
    }

    if (excerpts.length >= 5) break;
  }

  return excerpts;
}

// ─── AI-Powered Explanation (Claude) ────────────────────────────────────────

async function generateAIExplanation(
  text: string,
  signals: AIDetectionResult['signals'],
  aiProbability: number,
): Promise<{ explanation: string; recommendations: string[] }> {
  try {
    const client = await getAnthropicClient();

    const signalSummary = Object.entries(signals)
      .map(([k, v]) => `${k}: ${(v * 100).toFixed(1)}%`)
      .join(', ');

    const response = await client.messages.create({
      model: AI_MODEL,
      max_tokens: 512,
      system: [
        {
          type: 'text',
          text: `You are an academic integrity analysis assistant. You analyze writing signals and provide balanced, probabilistic assessments of whether text may be AI-generated. You NEVER make definitive accusations. You always present findings as probabilistic and acknowledge limitations. You provide constructive guidance.`,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: [
        {
          role: 'user',
          content: `Analyze these detection signals for a student submission:

AI Probability: ${aiProbability.toFixed(1)}%
Signals: ${signalSummary}
Text sample (first 300 chars): "${text.slice(0, 300)}"

Provide a JSON response with:
- "explanation": 2-3 sentences explaining what the signals mean in plain language, being careful to note this is probabilistic
- "recommendations": array of 3 specific, actionable items for the teacher to verify authenticity

Respond with valid JSON only.`,
        },
      ],
    });

    const content = response.content[0];
    if (content.type !== 'text') throw new Error('Unexpected response type');

    const parsed = JSON.parse(content.text.trim());
    return {
      explanation: parsed.explanation ?? buildFallbackExplanation(aiProbability, signals),
      recommendations: parsed.recommendations ?? buildFallbackRecommendations(aiProbability),
    };
  } catch {
    return {
      explanation: buildFallbackExplanation(aiProbability, signals),
      recommendations: buildFallbackRecommendations(aiProbability),
    };
  }
}

function buildFallbackExplanation(prob: number, signals: AIDetectionResult['signals']): string {
  const topSignals = Object.entries(signals)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 2)
    .map(([k]) => k.replace(/([A-Z])/g, ' $1').toLowerCase());

  if (prob < 30) {
    return `This submission shows characteristics consistent with authentic student writing. The analysis found low AI-likelihood signals, particularly strong natural variation in writing style.`;
  }
  if (prob < 60) {
    return `This submission shows some patterns that may warrant a closer look — specifically ${topSignals.join(' and ')}. These signals alone are not conclusive; many factors including the student's writing development can produce similar patterns.`;
  }
  return `This submission shows several patterns commonly associated with AI-generated text, particularly ${topSignals.join(' and ')}. This is a probabilistic assessment and should be verified through conversation with the student before drawing any conclusions.`;
}

function buildFallbackRecommendations(prob: number): string[] {
  const base = [
    'Review the student\'s previous submissions to compare writing style and complexity',
    'Consider having the student complete a brief in-class writing sample on the same topic',
    'Discuss the assignment with the student, asking them to explain specific passages or their research process',
  ];

  if (prob >= 65) {
    return [
      ...base,
      'Check if the submission was completed significantly faster than similar assignments',
    ].slice(0, 3);
  }
  return base;
}

// ─── Public API ──────────────────────────────────────────────────────────────

export async function analyzeTextForAI(input: AIDetectionInput): Promise<AIDetectionResult> {
  const { text, baseline } = input;
  const words = tokenize(text);
  const sentences = getSentences(text);
  const wordCount = words.length;
  const insufficientTextWarning = wordCount < MIN_WORDS_FOR_RELIABLE_ANALYSIS;

  const textHash = crypto.createHash('sha256').update(text).digest('hex');

  const signals: AIDetectionResult['signals'] = {
    perplexityScore:          computePerplexityProxy(words),
    burstinessScore:          computeBurstiness(sentences),
    stylometricScore:         computeStylometric(text),
    vocabularyRichnessScore:  computeVocabularyRichness(words),
    sentenceLengthVariance:   computeSentenceLengthVariance(sentences),
    writingHistoryDeviation:  computeHistoryDeviation(words, sentences, baseline ?? null),
  };

  const rawScore = computeCompositeScore(signals);
  const aiProbability = Math.round(rawScore * 100 * 10) / 10;

  const confidenceLevel = deriveConfidence(wordCount, !!baseline && baseline.submissionCount >= 3);
  const riskLevel = deriveRiskLevel(aiProbability, confidenceLevel);

  const flaggedExcerpts = extractFlaggedExcerpts(text, sentences, aiProbability);

  const { explanation, recommendations } = await generateAIExplanation(text, signals, aiProbability);

  return {
    textHash,
    textLength: wordCount,
    aiProbability,
    confidenceLevel,
    riskLevel,
    signals,
    flaggedExcerpts,
    explanation,
    recommendations,
    engineVersion: ENGINE_VERSION,
    insufficientTextWarning,
  };
}

/**
 * Update a student's writing baseline with a new authentic submission.
 * Should only be called after a teacher has confirmed the submission is authentic.
 */
export function computeBaselineUpdate(
  text: string,
  existingBaseline: StudentWritingBaseline | null,
): Omit<StudentWritingBaseline, 'submissionCount'> {
  const words = tokenize(text);
  const sentences = getSentences(text);

  const sentenceLengths = sentences.map(s => s.split(/\s+/).length);
  const avgSentLen = mean(sentenceLengths);
  const sentLenStdDev = stdDev(sentenceLengths);
  const wordLengths = words.map(w => w.length);
  const avgWordLen = mean(wordLengths);
  const wordLengthStdDev = stdDev(wordLengths);
  const ttr = new Set(words).size / Math.max(words.length, 1);
  const perplexity = computePerplexityProxy(words) * 100;
  const burstiness = 1 - computeBurstiness(sentences);

  if (!existingBaseline || existingBaseline.submissionCount === 0) {
    return {
      avgSentenceLength: avgSentLen,
      sentenceLengthStdDev: sentLenStdDev,
      avgWordLength: avgWordLen,
      wordLengthStdDev,
      typeTokenRatio: ttr,
      ttrStdDev: 0.05,  // no cross-submission data yet; use a conservative initial value
      avgPerplexity: perplexity,
      burstinessIndex: burstiness,
    };
  }

  // Exponential moving average with 0.3 weight on new sample
  const alpha = 0.3;
  return {
    avgSentenceLength: existingBaseline.avgSentenceLength * (1 - alpha) + avgSentLen * alpha,
    sentenceLengthStdDev: existingBaseline.sentenceLengthStdDev * (1 - alpha) + sentLenStdDev * alpha,
    avgWordLength: existingBaseline.avgWordLength * (1 - alpha) + avgWordLen * alpha,
    wordLengthStdDev: existingBaseline.wordLengthStdDev * (1 - alpha) + wordLengthStdDev * alpha,
    typeTokenRatio: existingBaseline.typeTokenRatio * (1 - alpha) + ttr * alpha,
    // EMA variance: weight past variance and current squared deviation from the pre-update mean
    ttrStdDev: Math.sqrt(
      (1 - alpha) * existingBaseline.ttrStdDev ** 2 +
      alpha * (ttr - existingBaseline.typeTokenRatio) ** 2,
    ),
    avgPerplexity: existingBaseline.avgPerplexity * (1 - alpha) + perplexity * alpha,
    burstinessIndex: existingBaseline.burstinessIndex * (1 - alpha) + burstiness * alpha,
  };
}
