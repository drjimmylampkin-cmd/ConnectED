'use client';

import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { clsx } from 'clsx';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
export type ButtonSize    = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:  ButtonVariant;
  size?:     ButtonSize;
  loading?:  boolean;
  icon?:     React.ReactNode;
  iconRight?: React.ReactNode;
  asChild?:  boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant  = 'primary',
    size     = 'md',
    loading  = false,
    icon,
    iconRight,
    disabled,
    children,
    className,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={clsx('btn', `btn-${variant}`, `btn-${size}`, className)}
      {...props}
    >
      {loading
        ? <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
        : icon && <span className="shrink-0" aria-hidden="true">{icon}</span>}
      {children}
      {!loading && iconRight && <span className="shrink-0" aria-hidden="true">{iconRight}</span>}
    </button>
  );
});
