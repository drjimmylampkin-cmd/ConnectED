'use client';

import { clsx } from 'clsx';

const variants = {
  default: 'bg-gray-100 text-gray-700',
  primary: 'bg-blue-50 text-cps-blue',
  success: 'bg-green-50 text-green-700',
  warning: 'bg-yellow-50 text-yellow-700',
  danger: 'bg-red-50 text-red-700',
  purple: 'bg-purple-50 text-purple-700',
  info: 'bg-cyan-50 text-cyan-700',
};

export function Badge({ children, variant = 'default', className }: {
  children: React.ReactNode;
  variant?: keyof typeof variants;
  className?: string;
}) {
  return (
    <span className={clsx('inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full', variants[variant], className)}>
      {children}
    </span>
  );
}
