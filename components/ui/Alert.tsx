'use client';

import { AlertCircle, CheckCircle, Info, AlertTriangle, X } from 'lucide-react';
import { clsx } from 'clsx';

export type AlertVariant = 'success' | 'warning' | 'danger' | 'info';

const VARIANT_CONFIG: Record<AlertVariant, {
  bg: string; text: string; Icon: React.ElementType;
}> = {
  success: { bg: 'var(--sem-success-bg)', text: 'var(--sem-success-text)', Icon: CheckCircle   },
  warning: { bg: 'var(--sem-warning-bg)', text: 'var(--sem-warning-text)', Icon: AlertTriangle },
  danger:  { bg: 'var(--sem-danger-bg)',  text: 'var(--sem-danger-text)',  Icon: AlertCircle   },
  info:    { bg: 'var(--sem-info-bg)',    text: 'var(--sem-info-text)',    Icon: Info          },
};

export interface AlertProps {
  variant?:    AlertVariant;
  title?:      string;
  children:    React.ReactNode;
  onDismiss?:  () => void;
  className?:  string;
  /** Renders without role="alert" — use when not announcing async results */
  silent?:     boolean;
}

export function Alert({
  variant   = 'danger',
  title,
  children,
  onDismiss,
  className,
  silent    = false,
}: AlertProps) {
  const { bg, text, Icon } = VARIANT_CONFIG[variant];

  return (
    <div
      role={silent ? undefined : 'alert'}
      className={clsx('flex items-start gap-3 rounded-xl px-4 py-3 text-sm', className)}
      style={{ background: bg, color: text }}
    >
      <Icon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <div>{children}</div>
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="shrink-0 p-0.5 rounded opacity-70 hover:opacity-100 transition-opacity"
          style={{ color: text }}
          aria-label="Dismiss"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
