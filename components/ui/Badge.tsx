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

const sizes = {
  sm: 'text-[10px] px-1.5 py-0.5',
  md: 'text-xs px-2 py-0.5',
  lg: 'text-sm px-2.5 py-1',
};

export function Badge({ children, variant = 'default', size = 'md', className }: {
  children: React.ReactNode;
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <span className={clsx('themed-badge inline-flex items-center gap-1 font-medium rounded-full', variants[variant], sizes[size], className)}>
      {children}
    </span>
  );
}
