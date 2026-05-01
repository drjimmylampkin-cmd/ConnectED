'use client';

import { clsx } from 'clsx';
import { Button, type ButtonProps } from './Button';

export interface EmptyStateAction extends Omit<ButtonProps, 'children' | 'icon' | 'iconRight'> {
  label: string;
}

export interface EmptyStateProps {
  icon?:        React.ReactNode;
  title:        string;
  description?: string;
  action?:      EmptyStateAction;
  className?:   string;
  size?:        'sm' | 'md' | 'lg';
}

const SIZE = {
  sm: { icon: 'w-8 h-8',  title: 'text-sm',  desc: 'text-xs', py: 'py-8'  },
  md: { icon: 'w-10 h-10', title: 'text-base', desc: 'text-sm', py: 'py-12' },
  lg: { icon: 'w-12 h-12', title: 'text-lg',  desc: 'text-sm', py: 'py-16' },
};

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  size = 'md',
}: EmptyStateProps) {
  const s = SIZE[size];
  const { label: actionLabel, ...actionProps } = action ?? { label: '' };

  return (
    <div
      className={clsx('flex flex-col items-center justify-center text-center', s.py, className)}
      role="status"
      aria-live="polite"
    >
      {icon && (
        <div
          className={clsx(s.icon, 'mb-4 opacity-30')}
          style={{ color: 'var(--t-text-secondary)' }}
          aria-hidden="true"
        >
          {icon}
        </div>
      )}
      <p className={clsx(s.title, 'font-semibold mb-1')} style={{ color: 'var(--t-text)' }}>
        {title}
      </p>
      {description && (
        <p className={clsx(s.desc, 'max-w-xs')} style={{ color: 'var(--t-text-secondary)' }}>
          {description}
        </p>
      )}
      {action && (
        <div className="mt-4">
          <Button {...actionProps}>{actionLabel}</Button>
        </div>
      )}
    </div>
  );
}
