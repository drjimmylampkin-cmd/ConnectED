'use client';

import { clsx } from 'clsx';

export function Card({ children, className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx('themed-card rounded-[var(--t-card-radius)]', className)}
      style={{
        background: 'var(--t-surface)',
        border: 'var(--t-card-border)',
        boxShadow: 'var(--t-card-shadow)',
        backdropFilter: 'var(--t-card-blur)',
        WebkitBackdropFilter: 'var(--t-card-blur)',
      }}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={clsx('px-5 py-4', className)} style={{ borderBottom: '1px solid var(--t-border)' }}>
      {children}
    </div>
  );
}

export function CardContent({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={clsx('p-5', className)}>{children}</div>;
}
