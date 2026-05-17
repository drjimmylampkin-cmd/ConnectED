import { describe, it, expect } from 'vitest';
import {
  getMockStudentDashboard,
  getMockTeacherDashboard,
  getMockAdminDashboard,
  getMockParentDashboard,
  getMockEarlyWarningDashboard,
  getMockMTSSDashboard,
  getMockEquityDashboard,
  getMockDistrictDashboard,
} from '@/lib/analytics/dashboard';

describe('dashboard mock generators carry _demo flag', () => {
  it('student mock is flagged as demo', () => {
    const d = getMockStudentDashboard('user-1');
    expect(d._demo).toBe(true);
    expect(d.student.id).toBe('user-1');
    expect(d.enrollments.length).toBeGreaterThan(0);
    expect(d.assignmentStats.completionRate).toBeGreaterThanOrEqual(0);
    expect(d.assignmentStats.completionRate).toBeLessThanOrEqual(100);
  });

  it('teacher mock is flagged as demo', () => {
    const d = getMockTeacherDashboard();
    expect(d._demo).toBe(true);
    expect(d.courses.length).toBeGreaterThan(0);
  });

  it('admin mock is flagged as demo', () => {
    const d = getMockAdminDashboard();
    expect(d._demo).toBe(true);
    expect(d.school.totalStudents).toBeGreaterThan(0);
    expect(d.attendanceRate).toBeGreaterThan(0);
  });

  it('parent mock is flagged as demo', () => {
    const d = getMockParentDashboard('student-1');
    expect(d._demo).toBe(true);
    expect(d.student.id).toBe('student-1');
  });

  it('early-warning mock has risk totals and a watchlist', () => {
    const d = getMockEarlyWarningDashboard('school-1');
    expect(d._demo).toBe(true);
    expect(d.schoolId).toBe('school-1');
    expect(d.riskTotals.critical + d.riskTotals.high + d.riskTotals.medium + d.riskTotals.low).toBeGreaterThan(0);
    expect(Array.isArray(d.watchlist)).toBe(true);
    expect(Array.isArray(d.topFactors)).toBe(true);
  });

  it('MTSS mock has tier counts and review queue', () => {
    const d = getMockMTSSDashboard('school-1');
    expect(d._demo).toBe(true);
    expect(d.tierCounts.tier1).toBeGreaterThan(0);
    expect(d.dueForReview.every(r => r.daysSinceLastReview >= r.reviewCycleDays)).toBe(true);
    expect(d.fidelityRate).toBeGreaterThanOrEqual(0);
    expect(d.fidelityRate).toBeLessThanOrEqual(100);
  });

  it('equity mock disaggregates by cohort and surfaces disparity flags', () => {
    const d = getMockEquityDashboard('school-1');
    expect(d._demo).toBe(true);
    expect(d.cohorts.length).toBeGreaterThan(0);
    expect(d.cohorts.every(c => c.enrollmentCount >= 0)).toBe(true);
    expect(d.disparityFlags.every(f => typeof f.gap === 'number')).toBe(true);
  });

  it('district mock aggregates schools and totals', () => {
    const d = getMockDistrictDashboard('CPS');
    expect(d._demo).toBe(true);
    expect(d.schools.length).toBeGreaterThan(0);
    const sumStudents = d.schools.reduce((s, sc) => s + sc.studentCount, 0);
    expect(d.totals.students).toBe(sumStudents);
  });
});
