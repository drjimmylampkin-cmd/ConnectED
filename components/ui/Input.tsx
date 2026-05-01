'use client';

import { forwardRef } from 'react';
import { clsx } from 'clsx';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?:    string;
  error?:    string;
  hint?:     string;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  /** Pass to render a <textarea> instead */
  multiline?: boolean;
  rows?: number;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, iconLeft, iconRight, multiline, rows = 3, className, id, ...props },
  ref,
) {
  const inputId = id ?? (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  const baseClass = clsx(
    'themed-input w-full text-sm',
    iconLeft  ? 'pl-9'  : 'pl-3',
    iconRight ? 'pr-9'  : 'pr-3',
    'py-2.5',
    error && 'border-[var(--sem-danger-text)]',
    className,
  );

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium mb-1.5"
          style={{ color: 'var(--t-text)' }}
        >
          {label}
        </label>
      )}
      <div className="relative">
        {iconLeft && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none w-4 h-4 flex items-center"
            style={{ color: 'var(--t-text-muted)' }} aria-hidden="true">
            {iconLeft}
          </span>
        )}
        {multiline ? (
          <textarea
            id={inputId}
            rows={rows}
            className={clsx(baseClass, 'resize-none')}
            aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
            aria-invalid={!!error}
            {...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>) as never}
          />
        ) : (
          <input
            ref={ref}
            id={inputId}
            className={baseClass}
            aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
            aria-invalid={!!error}
            {...props}
          />
        )}
        {iconRight && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-4 h-4 flex items-center"
            style={{ color: 'var(--t-text-muted)' }} aria-hidden="true">
            {iconRight}
          </span>
        )}
      </div>
      {error && (
        <p id={`${inputId}-error`} role="alert" className="mt-1 text-xs" style={{ color: 'var(--sem-danger-text)' }}>
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={`${inputId}-hint`} className="mt-1 text-xs" style={{ color: 'var(--t-text-muted)' }}>
          {hint}
        </p>
      )}
    </div>
  );
});

/** Standalone Select wrapper that matches Input styling */
export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?:  string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, hint, className, id, children, ...props },
  ref,
) {
  const inputId = id ?? (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium mb-1.5" style={{ color: 'var(--t-text)' }}>
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={inputId}
        className={clsx('themed-input w-full text-sm px-3 py-2.5 appearance-none', className)}
        aria-invalid={!!error}
        {...props}
      >
        {children}
      </select>
      {error && <p role="alert" className="mt-1 text-xs" style={{ color: 'var(--sem-danger-text)' }}>{error}</p>}
      {!error && hint && <p className="mt-1 text-xs" style={{ color: 'var(--t-text-muted)' }}>{hint}</p>}
    </div>
  );
});
