'use client';

interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
}

interface DataTableSimpleProps<T> {
  columns: Column<T>[];
  rows: T[];
  title?: string;
  emptyMessage?: string;
  onRowClick?: (row: T) => void;
}

export function DataTableSimple<T extends Record<string, unknown>>({
  columns, rows, title, emptyMessage = 'No data available', onRowClick,
}: DataTableSimpleProps<T>) {
  return (
    <div className="space-y-2">
      {title && (
        <h3 className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>{title}</h3>
      )}
      {rows.length === 0 ? (
        <p className="text-sm py-4 text-center" style={{ color: 'var(--t-text-muted)' }}>{emptyMessage}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--t-border)' }}>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`py-2 px-3 font-medium text-${col.align ?? 'left'}`}
                    style={{ color: 'var(--t-text-secondary)' }}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr
                  key={i}
                  className={onRowClick ? 'cursor-pointer transition-colors' : ''}
                  style={{ borderBottom: '1px solid var(--t-border)' }}
                  onClick={() => onRowClick?.(row)}
                  onMouseEnter={(e) => { if (onRowClick) e.currentTarget.style.background = 'var(--t-hover-bg)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = ''; }}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-2.5 px-3 text-${col.align ?? 'left'}`}
                      style={{ color: 'var(--t-text)' }}
                    >
                      {col.render ? col.render(row) : String(row[col.key] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
