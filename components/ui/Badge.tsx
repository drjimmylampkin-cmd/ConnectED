'use client';

import { clsx } from 'clsx';

const variants = {
  default: 'bg-[var(--t-badge-bg)] text-[var(--t-text-secondary)]',
  primary: 'bg-[var(--accent-light)] text-[var(--accent)]',
  success: 'bg-[var(--sem-success-bg)] text-[var(--sem-success-text)]',
  warning: 'bg-[var(--sem-warning-bg)] text-[var(--sem-warning-text)]',
  danger: 'bg-[var(--sem-danger-bg)] text-[var(--sem-danger-text)]',
  purple: 'bg-[var(--sem-purple-bg)] text-[var(--sem-purple-text)]',
  info: 'bg-[var(--sem-info-bg)] text-[var(--sem-info-text)]',
};

export function Badge({ children, variant = 'default', className }: {
  children: React.ReactNode;
  variant?: keyof typeof variants;
  className?: string;
}) {
  return (
    <span className={clsx('themed-badge inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full', variants[variant], className)}>
      {children}
    </span>
  );
}
