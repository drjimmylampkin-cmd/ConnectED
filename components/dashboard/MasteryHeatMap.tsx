'use client';

interface HeatMapProps {
  students: Array<{ studentName: string; scores: Record<string, number> }>;
  standards: string[];
  title?: string;
}

function scoreColor(score: number): string {
  if (score >= 90) return '#22c55e';
  if (score >= 80) return '#3b82f6';
  if (score >= 70) return '#f59e0b';
  if (score >= 60) return '#f97316';
  return '#ef4444';
}

export function MasteryHeatMap({ students, standards, title }: HeatMapProps) {
  return (
    <div className="space-y-3">
      {title && (
        <h3 className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>{title}</h3>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-xs" role="grid" aria-label={title ?? 'Standards mastery heat map'}>
          <thead>
            <tr>
              <th className="text-left py-2 px-2 font-medium sticky left-0" style={{ color: 'var(--t-text-secondary)', background: 'var(--t-surface)' }}>Student</th>
              {standards.map((s) => (
                <th key={s} className="py-2 px-2 font-medium text-center min-w-[52px]" style={{ color: 'var(--t-text-secondary)' }}>
                  {s}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {students.map((student) => (
              <tr key={student.studentName}>
                <td className="py-1.5 px-2 font-medium sticky left-0" style={{ color: 'var(--t-text)', background: 'var(--t-surface)' }}>
                  {student.studentName}
                </td>
                {standards.map((s) => {
                  const score = student.scores[s] ?? 0;
                  return (
                    <td key={s} className="py-1.5 px-2 text-center">
                      <div
                        className="mx-auto w-10 h-7 rounded flex items-center justify-center text-white font-bold text-[11px]"
                        style={{ background: scoreColor(score) }}
                        title={`${student.studentName}: ${s} = ${score}%`}
                      >
                        {score}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-2 text-[10px]" style={{ color: 'var(--t-text-secondary)' }}>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ background: '#22c55e' }} />90+</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ background: '#3b82f6' }} />80-89</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ background: '#f59e0b' }} />70-79</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ background: '#f97316' }} />60-69</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ background: '#ef4444' }} />&lt;60</span>
      </div>
    </div>
  );
}
