export type AttendanceStatus = 'present' | 'absent' | 'tardy' | 'excused' | 'remote_present';

export function normalizeAttendanceStatus(status: string, minutesLate = 0): AttendanceStatus {
  const normalized = status.trim().toLowerCase();

  if (normalized === 'excused') return 'excused';
  if (normalized === 'remote_present') return 'remote_present';
  if (normalized === 'absent') return 'absent';
  if (normalized === 'tardy') return 'tardy';
  if (minutesLate > 0) return 'tardy';

  return 'present';
}

export function attendanceRiskContribution(records: Array<{ status: string; minutesLate?: number | null }>) {
  if (records.length === 0) return { attendancePct: 100, tardyCount: 0, absentCount: 0 };

  let presentEquivalent = 0;
  let tardyCount = 0;
  let absentCount = 0;

  for (const record of records) {
    const status = normalizeAttendanceStatus(record.status, record.minutesLate ?? 0);

    if (status === 'present' || status === 'remote_present') presentEquivalent += 1;
    else if (status === 'excused') presentEquivalent += 1;
    else if (status === 'tardy') {
      presentEquivalent += 0.5;
      tardyCount += 1;
    } else {
      absentCount += 1;
    }
  }

  return {
    attendancePct: Math.round((presentEquivalent / records.length) * 10000) / 100,
    tardyCount,
    absentCount,
  };
}
