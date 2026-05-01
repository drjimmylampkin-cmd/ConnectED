'use client';

/**
 * RubricPreview — print-ready, read-only rubric view.
 *
 * Used in the wizard's final step and as a standalone viewer.
 * Exports:
 *   - Print / PDF via window.print()  (this component is the print target)
 *   - CSV   via client-side Blob download
 *   - Copy  as a Markdown table to clipboard
 */

import { Printer, Download, Copy, Check } from 'lucide-react';
import { useState } from 'react';

export interface PreviewCriterion {
  id: string;
  title: string;
  description: string | null;
  weight: number;
}

export interface PreviewLevel {
  id: string;
  label: string;
  points: number;
}

interface RubricPreviewProps {
  title: string;
  description?: string | null;
  educationLevel?: string;
  type?: string;
  scoringType?: string;
  criteria:    PreviewCriterion[];
  levels:      PreviewLevel[];
  descriptors: Record<string, string>;
  maxScore?:   number;
  showExport?: boolean;
}

function levelColor(order: number, total: number): string {
  if (total <= 1) return 'var(--accent)';
  const hues = [142, 197, 38, 0]; // green → yellow-green → orange → red
  const hue  = hues[Math.min(order, hues.length - 1)] ?? 0;
  return `hsl(${hue} 65% 42%)`;
}

export function RubricPreview({
  title, description, educationLevel, type, scoringType,
  criteria, levels, descriptors, maxScore, showExport = true,
}: RubricPreviewProps) {
  const [copied, setCopied] = useState(false);

  function handlePrint() {
    window.print();
  }

  function handleCSV() {
    const header = ['Criterion', 'Description', 'Weight', ...levels.map(l => `${l.label} (${l.points} pts)`)];
    const rows   = criteria.map(c => [
      c.title,
      c.description ?? '',
      String(c.weight),
      ...levels.map(l => descriptors[`${c.id}:${l.id}`] ?? ''),
    ]);
    const csv = [header, ...rows]
      .map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_rubric.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleCopyMarkdown() {
    const levelHeaders = levels.map(l => l.label).join(' | ');
    const sep          = ['---', '---', ...levels.map(() => '---')].join(' | ');
    const rows         = criteria.map(c =>
      [c.title, c.description ?? '', ...levels.map(l =>
        (descriptors[`${c.id}:${l.id}`] ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' '),
      )].join(' | '),
    );
    const md = [`# ${title}`, '', `| Criterion | Description | ${levelHeaders} |`, `| ${sep} |`, ...rows.map(r => `| ${r} |`)].join('\n');
    navigator.clipboard.writeText(md).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <>
      {/* Print-only hide header for cleaner output */}
      <style>{`
        @media print {
          body > *:not(.rubric-preview-root) { display: none !important; }
          .rubric-preview-root { padding: 0 !important; }
          .no-print { display: none !important; }
          table { page-break-inside: auto; }
          tr    { page-break-inside: avoid; }
        }
      `}</style>

      <div className="rubric-preview-root space-y-4">
        {/* Export toolbar */}
        {showExport && (
          <div className="no-print flex items-center gap-2 flex-wrap">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
              style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}
            >
              <Printer className="w-3.5 h-3.5" /> Print / PDF
            </button>
            <button
              onClick={handleCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
              style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <button
              onClick={handleCopyMarkdown}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
              style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}
            >
              {copied ? <Check className="w-3.5 h-3.5" style={{ color: 'var(--sem-success-text)' }} /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied!' : 'Copy Markdown'}
            </button>
          </div>
        )}

        {/* Rubric header */}
        <div className="rounded-xl p-5" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
          <h2 className="text-lg font-bold mb-1" style={{ color: 'var(--t-text)' }}>{title || 'Untitled Rubric'}</h2>
          {description && <p className="text-sm mb-2" style={{ color: 'var(--t-text-secondary)' }}>{description}</p>}
          <div className="flex flex-wrap gap-3 text-xs" style={{ color: 'var(--t-text-muted)' }}>
            {educationLevel && <span>Level: {educationLevel}</span>}
            {type           && <span>Type: {type.replace(/_/g, ' ')}</span>}
            {scoringType    && <span>Scoring: {scoringType}</span>}
            {maxScore != null && (
              <span className="font-semibold" style={{ color: 'var(--accent)' }}>Max: {maxScore} pts</span>
            )}
            <span>{criteria.length} criteria × {levels.length} levels</span>
          </div>
        </div>

        {/* Level legend */}
        <div className="flex flex-wrap gap-2">
          {levels.map((l, i) => (
            <div key={l.id} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium" style={{ background: `${levelColor(i, levels.length)}18`, color: levelColor(i, levels.length) }}>
              <span className="w-2 h-2 rounded-full inline-block" style={{ background: levelColor(i, levels.length) }} />
              {l.label} — {l.points} pts
            </div>
          ))}
        </div>

        {/* The grid */}
        {criteria.length > 0 && levels.length > 0 ? (
          <div className="overflow-x-auto rounded-xl" style={{ border: '1px solid var(--t-border)' }}>
            <table className="w-full border-collapse text-xs" style={{ minWidth: `${180 + levels.length * 200}px` }}>
              <thead>
                <tr style={{ background: 'var(--t-surface-alt)' }}>
                  <th className="px-3 py-2.5 text-left font-semibold w-40" style={{ color: 'var(--t-text-secondary)', borderBottom: '2px solid var(--t-border)' }}>
                    Criterion
                  </th>
                  {levels.map((l, i) => (
                    <th key={l.id} className="px-3 py-2.5 text-center font-semibold" style={{ color: levelColor(i, levels.length), borderBottom: '2px solid var(--t-border)', borderLeft: '1px solid var(--t-border)', minWidth: 180 }}>
                      {l.label}<br />
                      <span className="font-normal text-[10px]" style={{ color: 'var(--t-text-muted)' }}>{l.points} {l.points === 1 ? 'pt' : 'pts'}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {criteria.map((c, ri) => (
                  <tr key={c.id} style={{ borderBottom: ri < criteria.length - 1 ? '1px solid var(--t-border)' : undefined }}>
                    <td className="px-3 py-3 align-top" style={{ background: 'var(--t-surface)', borderRight: '2px solid var(--t-border)' }}>
                      <p className="font-semibold leading-snug" style={{ color: 'var(--t-text)' }}>{c.title}</p>
                      {c.description && <p className="mt-0.5 text-[10px] leading-snug" style={{ color: 'var(--t-text-muted)' }}>{c.description}</p>}
                      <p className="mt-1 text-[10px] font-medium" style={{ color: 'var(--t-text-muted)' }}>Weight ×{c.weight}</p>
                    </td>
                    {levels.map((l, ci) => {
                      const text = descriptors[`${c.id}:${l.id}`] ?? '';
                      return (
                        <td key={l.id} className="px-3 py-3 align-top" style={{ borderLeft: '1px solid var(--t-border)', color: 'var(--t-text-secondary)', lineHeight: 1.5 }}>
                          {text || <span style={{ color: 'var(--t-text-muted)', fontStyle: 'italic' }}>—</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm py-8 text-center" style={{ color: 'var(--t-text-muted)' }}>
            No criteria or levels defined yet.
          </p>
        )}
      </div>
    </>
  );
}
