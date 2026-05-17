/**
 * Banner shown when a dashboard response includes `_demo: true`.
 *
 * The API returns mock data when no real records exist for the tenant
 * (or when database queries fail in dev/preview). Surfacing this to the
 * UI prevents users from acting on fabricated information.
 */

import { AlertTriangle } from 'lucide-react';

export interface DemoBannerProps {
  isDemo: boolean | undefined;
  context?: string;
  className?: string;
}

export function DemoBanner({ isDemo, context, className = '' }: DemoBannerProps) {
  if (!isDemo) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="demo-banner"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${className}`}
      style={{
        background: 'var(--sem-warning-bg, #fef3c7)',
        borderColor: 'var(--sem-warning-border, #fbbf24)',
        color: 'var(--sem-warning-text, #92400e)',
      }}
    >
      <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="text-sm">
        <div className="font-semibold">Sample data</div>
        <div className="opacity-90">
          {context ?? 'This view is showing placeholder data because no real records exist in your tenant yet, or because the database is unavailable.'}
        </div>
      </div>
    </div>
  );
}
