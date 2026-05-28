/**
 * SafeLink — wraps next/link for internal hrefs and emits a safe
 * <a target="_blank" rel="noopener noreferrer"> for external ones.
 *
 * External hosts can be allowlisted via NEXT_PUBLIC_ALLOWED_EXTERNAL_LINK_HOSTS
 * (comma-separated). When the env var is unset/empty, all well-formed
 * external hrefs are allowed; when set, only listed hostnames are
 * allowed and others render as a non-link <span> with an explanation.
 */

import Link from 'next/link';
import type { ReactNode } from 'react';

function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

function isAllowedExternalHref(href: string): boolean {
  try {
    const url = new URL(href);
    const allowedHosts = new Set(
      (process.env.NEXT_PUBLIC_ALLOWED_EXTERNAL_LINK_HOSTS ?? '')
        .split(',')
        .map((host) => host.trim())
        .filter(Boolean),
    );
    return allowedHosts.size === 0 || allowedHosts.has(url.hostname);
  } catch {
    return false;
  }
}

export function SafeLink({
  href,
  children,
  className,
  ariaLabel,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  if (isExternalHref(href)) {
    if (!isAllowedExternalHref(href)) {
      return (
        <span
          className={className}
          aria-label={ariaLabel ?? 'External link blocked by policy'}
          title="External link blocked by policy"
        >
          {children}
        </span>
      );
    }
    return (
      <a
        href={href}
        className={className}
        aria-label={ariaLabel}
        target="_blank"
        rel="noopener noreferrer"
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={className} aria-label={ariaLabel}>
      {children}
    </Link>
  );
}
