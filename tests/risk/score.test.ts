import { describe, it, expect } from 'vitest';
import { scoreRisk, MODEL_VERSION, TIER_THRESHOLDS, type RiskSignals } from '@/lib/risk';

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

  // Exact-boundary and just-below transitions for the rounded-score → tier
  // mapping. Each case is a real signal combination whose weighted score lands
  // on (or just under) a TIER_THRESHOLDS cutoff; see the inline raw scores.
  describe('tier boundaries', () => {
    it('exposes the cutoffs it tests against', () => {
      expect(TIER_THRESHOLDS).toEqual({ critical: 0.70, high: 0.35, medium: 0.15 });
    });

    it('rounded 0.70 ⇒ critical, 0.69 ⇒ high', () => {
      // A=G=E maxed → 0.25+0.30+0.15 = 0.70
      expect(scoreRisk(signals({ attendancePct: 70, avgGrade: 45, loginDaysLast14: 0 })).tier)
        .toBe('critical');
      // same but engagement factor 0.9 → 0.685 → rounds to 0.69
      expect(scoreRisk(signals({ attendancePct: 70, avgGrade: 45, loginDaysLast14: 1 })).tier)
        .toBe('high');
    });

    it('rounded 0.35 ⇒ high, 0.34 ⇒ medium', () => {
      // attendance maxed (0.25) + grades factor 0.333 (0.10) → 0.35
      expect(scoreRisk(signals({ attendancePct: 70, avgGrade: 65 })).tier).toBe('high');
      // attendance maxed (0.25) + grades factor 0.30 (0.09) → 0.34
      expect(scoreRisk(signals({ attendancePct: 70, avgGrade: 66 })).tier).toBe('medium');
    });

    it('rounded 0.15 ⇒ medium, 0.14 ⇒ low', () => {
      // engagement maxed (login 0) → 0.15
      expect(scoreRisk(signals({ loginDaysLast14: 0 })).tier).toBe('medium');
      // engagement factor 0.9 (login 1) → 0.135 → rounds to 0.14
      expect(scoreRisk(signals({ loginDaysLast14: 1 })).tier).toBe('low');
    });

    it('rounds a raw score just under 0.15 up into medium', () => {
      // grades factor (75-60.2)/30 = 0.4933 → 0.4933*0.30 = 0.148 → round2 → 0.15
      const r = scoreRisk(signals({ avgGrade: 60.2 }));
      expect(r.score).toBe(0.15);
      expect(r.tier).toBe('medium');
    });
  });
});
