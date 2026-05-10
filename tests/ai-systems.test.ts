import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { assertAIConfigured, AIProviderUnavailableError } from '../lib/ai/provider';
import { parseProviderJson, tutorResponseSchema } from '../lib/ai/json-schema';
import { buildTutorContext } from '../lib/ai/tutor-context';
import { analyzeTextForAI } from '../lib/integrity/ai-detection';
import { buildAIReviewAuditData } from '../lib/integrity/review';
import { checkForPlagiarism, PlagiarismProviderUnavailableError } from '../lib/integrity/plagiarism';
import type { SessionPayload } from '../types/auth';

test('AI provider unavailable returns explicit failure', () => {
  const oldAnthropic = process.env.ANTHROPIC_API_KEY;
  const oldOpenAI = process.env.OPENAI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.OPENAI_API_KEY;
  assert.throws(() => assertAIConfigured(), AIProviderUnavailableError);
  if (oldAnthropic) process.env.ANTHROPIC_API_KEY = oldAnthropic;
  if (oldOpenAI) process.env.OPENAI_API_KEY = oldOpenAI;
});

test('malformed AI output is rejected before display', () => {
  assert.throws(() => parseProviderJson('{"answer":"missing citations"}', tutorResponseSchema), /schema validation/);
});

test('tutor cannot build context for nonexistent course data', async () => {
  const fakeDb = {
    course: { findFirst: async () => null },
    assignment: { findMany: async () => [] },
    grade: { findMany: async () => [] },
    contentProgress: { findMany: async () => [] },
    contentEmbedding: { findMany: async () => [] },
  };
  const context = await buildTutorContext({
    schoolId: '00000000-0000-0000-0000-000000000001',
    userId: '00000000-0000-0000-0000-000000000002',
    courseId: '00000000-0000-0000-0000-000000000003',
    question: 'What should I study?',
    database: fakeDb as never,
  });
  assert.equal(context, null);
});

test('AI detection computes all feature scores and textHash', async () => {
  const result = await analyzeTextForAI({
    text: 'This paragraph explains photosynthesis in a clear but varied way. Plants use sunlight, water, and carbon dioxide to produce glucose and oxygen. The process matters because ecosystems depend on producers for energy, and students can observe evidence by tracking plant growth under different light conditions.',
    studentId: 'student-1',
    schoolId: 'school-1',
    baseline: null,
  });
  assert.match(result.textHash, /^[a-f0-9]{64}$/);
  assert.equal(typeof result.signals.perplexityScore, 'number');
  assert.equal(typeof result.signals.burstinessScore, 'number');
  assert.equal(typeof result.signals.stylometricScore, 'number');
  assert.equal(typeof result.signals.vocabularyRichnessScore, 'number');
  assert.equal(typeof result.signals.sentenceLengthVariance, 'number');
  assert.equal(typeof result.signals.writingHistoryDeviation, 'number');
});


test('plagiarism provider unavailable returns configuration failure', async () => {
  const oldKey = process.env.TURNITIN_API_KEY;
  const oldUrl = process.env.TURNITIN_BASE_URL;
  delete process.env.TURNITIN_API_KEY;
  delete process.env.TURNITIN_BASE_URL;
  await assert.rejects(() => checkForPlagiarism({
    text: 'This is a long enough essay body to request a provider based similarity check without local fabricated scoring.',
    submissionId: 'sub-1', studentId: 'student-1', schoolId: 'school-1', courseId: 'course-1', assignmentId: 'assignment-1',
  }), PlagiarismProviderUnavailableError);
  if (oldKey) process.env.TURNITIN_API_KEY = oldKey;
  if (oldUrl) process.env.TURNITIN_BASE_URL = oldUrl;
});

test('teacher review audit data captures override transition', () => {
  const session = {
    sub: 'teacher-1', userId: 'teacher-1', schoolId: 'school-1', roles: ['teacher'], permissions: [],
    jti: 'jti', email: 't@example.edu', firstName: 'T', lastName: 'E', iat: 1, exp: 2,
  } as SessionPayload;
  const audit = buildAIReviewAuditData({
    session,
    reportId: 'report-1',
    studentId: 'student-1',
    before: { status: 'pending' },
    after: { status: 'reviewed', teacherOverride: 'human' },
  });
  assert.equal(audit.resource, 'ai_detection_report');
  assert.equal(audit.action, 'review');
  assert.deepEqual(audit.diff, { before: { status: 'pending' }, after: { status: 'reviewed', teacherOverride: 'human' }, reportId: 'report-1' });
});

test('API routes do not expose fake demo data outside explicit demo gate', () => {
  function files(dir: string): string[] {
    return readdirSync(dir).flatMap((entry) => {
      const path = join(dir, entry);
      return statSync(path).isDirectory() ? files(path) : [path];
    });
  }
  const offenders = files('app/api')
    .filter((file) => file.endsWith('.ts'))
    .filter((file) => {
      const text = readFileSync(file, 'utf8');
      if (!/(DEMO_|_demo|mock|canned|fallback to mock)/i.test(text)) return false;
      return !text.includes('NEXT_PUBLIC_DEMO_MODE') && !file.includes('/api/mock-ai/');
    });
  assert.deepEqual(offenders, []);
});
