'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbSegment {
  label: string;
  href?: string;
}

export function Breadcrumb({ segments }: { segments: BreadcrumbSegment[] }) {
  if (segments.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs mb-4">
      {segments.map((seg, i) => {
        const isLast = i === segments.length - 1;
        return (
          <span key={i} className="flex items-center gap-1">
            {i > 0 && (
              <ChevronRight
                className="w-3 h-3 shrink-0"
                style={{ color: 'var(--t-text-muted)' }}
                aria-hidden="true"
              />
            )}
            {isLast || !seg.href ? (
              <span
                style={{ color: isLast ? 'var(--t-text-secondary)' : 'var(--accent)' }}
                aria-current={isLast ? 'page' : undefined}
              >
                {seg.label}
              </span>
            ) : (
              <Link
                href={seg.href}
                className="hover:underline transition-colors"
                style={{ color: 'var(--accent)' }}
              >
                {seg.label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
