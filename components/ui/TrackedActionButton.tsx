'use client';

/**
 * TrackedActionButton — single canonical UI button bound to an entry in
 * the UI action registry. Resolves label, target, method, RBAC hint,
 * confirmation, and analytics tracking from lib/ui/action-registry.ts so
 * the call site only has to specify the actionKey (and optional params/
 * body / disabled / onSuccess / onError).
 *
 * Behavior:
 *   - actionKey unknown            -> disabled button with "Unknown action".
 *   - action.productionReady=false -> disabled with disabledReason from
 *                                     the registry (or the prop override).
 *   - requiresConfirmation         -> window.confirm() before proceeding.
 *   - tracksAnalytics              -> fire-and-forget POST to
 *                                     /api/analytics/events with
 *                                     keepalive=true so navigation
 *                                     doesn't drop the event.
 *   - method === 'CLIENT_NAV'      -> next/navigation router.push().
 *   - other methods                -> fetch(api, {method, body, ...}).
 *
 * FormData bodies are sent as-is (no content-type header so the browser
 * sets multipart with boundary); other bodies are JSON-stringified.
 */

import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { UI_ACTIONS } from '@/lib/ui/action-registry';

export interface TrackedActionButtonProps {
  actionKey: string;
  params?: Record<string, string>;
  body?: unknown;
  disabled?: boolean;
  disabledReason?: string;
  children?: ReactNode;
  className?: string;
  onSuccess?: (result: unknown) => void;
  onError?: (error: Error) => void;
}

export function TrackedActionButton({
  actionKey,
  params,
  body,
  disabled,
  disabledReason,
  children,
  className,
  onSuccess,
  onError,
}: TrackedActionButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const action = UI_ACTIONS.find((item) => item.key === actionKey);

  if (!action) {
    return (
      <button type="button" className={className} disabled title="Unknown action" aria-disabled>
        {children ?? 'Unavailable'}
      </button>
    );
  }

  const reason = disabledReason ?? action.disabledReason;
  const isDisabled = Boolean(disabled) || pending || !action.productionReady;

  function replaceParams(template: string): string {
    let value = template;
    for (const [key, paramValue] of Object.entries(params ?? {})) {
      value = value.replace(`:${key}`, encodeURIComponent(paramValue));
    }
    return value;
  }

  async function handleClick() {
    if (isDisabled) return;
    if (!action) return;
    if (action.requiresConfirmation && !window.confirm(`Continue with "${action.label}"?`)) {
      return;
    }
    setPending(true);
    try {
      if (action.tracksAnalytics) {
        fetch('/api/analytics/events', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            event: 'ui.action.clicked',
            properties: { actionKey: action.key, category: action.category },
          }),
          keepalive: true,
        }).catch(() => undefined);
      }

      if (action.method === 'CLIENT_NAV') {
        router.push(action.route ? replaceParams(action.route) : '/');
        return;
      }

      if (!action.api) {
        throw new Error(`Action ${action.key} has no API target`);
      }

      const init: RequestInit = { method: action.method };
      if (body instanceof FormData) {
        init.body = body;
      } else if (body != null) {
        init.headers = { 'content-type': 'application/json' };
        init.body = JSON.stringify(body);
      }

      const response = await fetch(replaceParams(action.api), init);
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          result && typeof result === 'object' && 'error' in result && typeof (result as { error?: unknown }).error === 'string'
            ? (result as { error: string }).error
            : `Action failed: ${response.status}`;
        throw new Error(message);
      }
      onSuccess?.(result);
    } catch (error) {
      onError?.(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      className={className}
      disabled={isDisabled}
      title={isDisabled ? reason ?? 'Unavailable' : action.description}
      aria-disabled={isDisabled}
      aria-busy={pending}
      onClick={handleClick}
    >
      {pending ? 'Working…' : children ?? action.label}
    </button>
  );
}
