'use client';

import { clsx } from 'clsx';

interface SkeletonProps {
  className?: string;
  /** Width — defaults to 100% */
  w?: string;
  /** Height — defaults to 1rem */
  h?: string;
  /** Makes circular */
  circle?: boolean;
}

export function Skeleton({ className, w, h, circle }: SkeletonProps) {
  return (
    <span
      className={clsx('skeleton block', circle && 'rounded-full', className)}
      style={{ width: w ?? '100%', height: h ?? '1rem', borderRadius: circle ? '50%' : undefined }}
      aria-hidden="true"
    />
  );
}

/** Pre-built skeleton for a stats bar (3-column grid) */
export function StatsSkeleton({ cols = 3 }: { cols?: number }) {
  return (
    <div className={`grid gap-3`} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {Array.from({ length: cols }).map((_, i) => (
        <div key={i} className="rounded-xl p-4 space-y-2" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
          <Skeleton h="1.5rem" w="40%" />
          <Skeleton h="0.75rem" w="60%" />
        </div>
      ))}
    </div>
  );
}

/** Pre-built skeleton for a list of card rows */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-4 rounded-xl"
          style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
          <Skeleton circle w="2.25rem" h="2.25rem" />
          <div className="flex-1 space-y-2">
            <Skeleton h="0.875rem" w="55%" />
            <Skeleton h="0.75rem"  w="35%" />
          </div>
          <Skeleton h="1.25rem" w="3rem" />
        </div>
      ))}
    </div>
  );
}

/** Pre-built skeleton for a 3-column course card grid */
export function CardGridSkeleton({ cards = 6 }: { cards?: number }) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="rounded-2xl overflow-hidden"
          style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
          <Skeleton h="0.5rem" />
          <div className="p-4 space-y-3">
            <Skeleton h="1.25rem" w="40%" />
            <Skeleton h="0.875rem" w="80%" />
            <Skeleton h="0.75rem" w="30%" />
          </div>
        </div>
      ))}
    </div>
  );
}
