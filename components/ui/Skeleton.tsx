import { clsx } from 'clsx';

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx('skeleton-shimmer rounded-md bg-[var(--t-surface-alt)]', className)}
      aria-hidden="true"
      {...props}
    />
  );
}

export function KPICardSkeleton() {
  return (
    <div className="rounded-xl p-4 flex flex-col gap-3 bg-[var(--t-surface)] border border-[var(--t-border)]">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-8 rounded-lg" />
      </div>
      <Skeleton className="h-7 w-16" />
      <div className="flex items-center justify-between">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-16" />
      </div>
    </div>
  );
}

export function DataTableSkeleton({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--t-border)]">
      <div className="bg-[var(--t-surface-alt)] px-4 py-3 flex gap-4">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} className="h-4 flex-1" />
        ))}
      </div>
      <div className="divide-y divide-[var(--t-border)]">
        {Array.from({ length: rows }).map((_, ri) => (
          <div key={ri} className="px-4 py-3 flex gap-4">
            {Array.from({ length: columns }).map((_, ci) => (
              <Skeleton key={ci} className="h-4 flex-1" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="rounded-[var(--t-card-radius)] bg-[var(--t-surface)] border border-[var(--t-border)] p-5 space-y-3">
      <Skeleton className="h-5 w-1/3" />
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className="h-4" style={{ width: `${80 - i * 15}%` }} />
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <section className="mx-auto max-w-7xl space-y-6 p-4 md:p-6" aria-label="Loading dashboard">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICardSkeleton />
        <KPICardSkeleton />
        <KPICardSkeleton />
        <KPICardSkeleton />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CardSkeleton lines={4} />
        <CardSkeleton lines={4} />
      </div>
      <DataTableSkeleton rows={5} columns={4} />
    </section>
  );
}
