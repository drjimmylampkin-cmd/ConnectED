'use client';

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (value instanceof Date) return value.toLocaleString();
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export function DataTable({ rows }: { rows: Array<Record<string, unknown>> }) {
  const columns = Array.from(new Set(rows.flatMap((row) => Object.keys(row))))
    .filter((column) => !['passwordHash', 'mfaSecret', 'secret', 'config'].includes(column))
    .slice(0, 8);

  return (
    <div className="overflow-x-auto rounded-xl border" style={{ borderColor: 'var(--t-border)' }}>
      <table className="min-w-full text-sm">
        <caption className="sr-only">API-backed records</caption>
        <thead style={{ background: 'var(--t-surface-alt)' }}>
          <tr>
            {columns.map((column) => <th key={column} scope="col" className="px-4 py-3 text-start font-semibold" style={{ color: 'var(--t-text-secondary)' }}>{column}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
          {rows.map((row, index) => (
            <tr key={String(row.id ?? index)}>
              {columns.map((column) => <td key={column} className="max-w-xs truncate px-4 py-3" style={{ color: 'var(--t-text)' }}>{formatValue(row[column])}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
