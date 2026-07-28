import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');
function read(rel: string): string {
  return readFileSync(path.join(ROOT, rel), 'utf8');
}

describe('AI route policy and provenance', () => {
  it('gates high-impact and student-facing AI routes through the policy helper', () => {
    expect(read('app/api/ai/tutor/route.ts')).toMatch(/assertAIPolicy\(guarded\.ctx\.session, body\.mode\)/);
    expect(read('app/api/ai/essay/route.ts')).toMatch(/assertAIPolicy\(session, 'essay_feedback'\)/);
    expect(read('app/api/ai/risk-summary/route.ts')).toMatch(/assertAIPolicy\(guarded\.ctx\.session, 'risk_summary'\)/);
  });

  it('exposes fallback degradation state to callers and persisted provenance', () => {
    expect(read('lib/ai/tutor-engine.ts')).toMatch(/degraded: response\.degraded/);
    expect(read('app/api/ai/essay/route.ts')).toMatch(/degraded: response\.degraded/);
    expect(read('app/api/ai/risk-summary/route.ts')).toMatch(/degraded: response\.degraded/);
  });

  it('redacts obvious sensitive text before essay context is sent to a model', () => {
    expect(read('app/api/ai/essay/route.ts')).toMatch(/redactStudentSensitiveText\(submission\.body\.slice/);
  });
});
