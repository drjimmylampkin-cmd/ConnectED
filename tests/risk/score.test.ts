import { describe, it, expect } from 'vitest';
import { scoreRisk, MODEL_VERSION, type RiskSignals } from '@/lib/risk';

function signals(over: Partial<RiskSignals> = {}): RiskSignals {
  return {
    attendancePct:    100,
    avgGrade:         100,
    missedAssignments: 0,
    lateSubmissions:   0,
    loginDaysLast14:  14,
    sampleSize: { attendanceRecords: 30, gradedSubmissions: 10, pastDueAssignments: 10 },
    computedAt: new Date(),
    ...over,
  };
}

describe('risk.scoreRisk', () => {
  it('returns "low" tier for a healthy student', () => {
    const out = scoreRisk(signals());
    expect(out.tier).toBe('low');
    expect(out.score).toBeLessThan(0.25);
    expect(out.modelVersion).toBe(MODEL_VERSION);
  });

  it('weighs attendance + grades + submissions + engagement at the right tiers', () => {
    const r = scoreRisk(signals({
      attendancePct:     70,   // attendance factor = 1.0
      avgGrade:          45,   // grades     factor = 1.0
      missedAssignments:  7,   // submissions factor = 1.0 (capped)
      lateSubmissions:    0,
      loginDaysLast14:    0,   // engagement factor = 1.0
    }));
    expect(r.score).toBeGreaterThanOrEqual(0.99);
    expect(r.tier).toBe('critical');
  });

  it('clamps factors to [0, 1]', () => {
    const r = scoreRisk(signals({
      attendancePct:    100,    // factor 0
      avgGrade:          80,    // factor below 0 — clamped
      missedAssignments:  0,
      lateSubmissions:    0,
      loginDaysLast14:   14,
    }));
    expect(r.factors.attendance).toBeGreaterThanOrEqual(0);
    expect(r.factors.grades).toBeGreaterThanOrEqual(0);
    expect(r.factors.submissions).toBeGreaterThanOrEqual(0);
    expect(r.factors.engagement).toBeGreaterThanOrEqual(0);
  });

  it('produces medium tier when only one factor is in trouble', () => {
    const r = scoreRisk(signals({
      attendancePct:    100,
      avgGrade:          55,           // grades factor = (75-55)/30 ≈ 0.667
      missedAssignments: 0,
      lateSubmissions:   0,
      loginDaysLast14:   14,
    }));
    expect(r.tier).toBe('medium');
  });

  it('is deterministic — same input → same output', () => {
    const a = scoreRisk(signals({ avgGrade: 60, attendancePct: 80 }));
    const b = scoreRisk(signals({ avgGrade: 60, attendancePct: 80 }));
    expect(a).toEqual(b);
  });

  it('tier ordering: low < medium < high < critical', () => {
    const seq = [
      scoreRisk(signals()).tier,
      scoreRisk(signals({ avgGrade: 60 })).tier,
      scoreRisk(signals({ avgGrade: 50, attendancePct: 80 })).tier,
      scoreRisk(signals({
        avgGrade: 45, attendancePct: 70, missedAssignments: 5, loginDaysLast14: 0,
      })).tier,
    ];
    expect(seq[0]).toBe('low');
    expect(seq).toContain('medium');
    expect(seq).toContain('high');
    expect(seq[3]).toBe('critical');
  });
});
