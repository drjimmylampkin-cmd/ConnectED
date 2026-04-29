'use client';

/**
 * SessionProvider — wraps the app in a React context that holds the current
 * user's session. Hydrates from the /api/auth/me endpoint on first mount.
 *
 * Usage:
 *   import { useSession } from '@/components/auth/SessionProvider';
 *   const { user, isLoading } = useSession();
 */

import {
  createContext, useContext, useEffect, useState, useCallback,
  type ReactNode,
} from 'react';
import type { ActiveSession } from '@/types/auth';

// ─── context ─────────────────────────────────────────────────────────────────

interface SessionContextValue {
  user: ActiveSession | null;
  isLoading: boolean;
  /** Re-fetch session from the server — call after login / role change. */
  refresh: () => Promise<void>;
  /** Clear local state — call after logout. */
  clear: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

// ─── provider ────────────────────────────────────────────────────────────────

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user,      setUser]      = useState<ActiveSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
      if (res.ok) {
        const data = await res.json() as { user: ActiveSession | null };
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSession();
  }, [fetchSession]);

  const clear = useCallback(() => {
    setUser(null);
  }, []);

  return (
    <SessionContext.Provider value={{ user, isLoading, refresh: fetchSession, clear }}>
      {children}
    </SessionContext.Provider>
  );
}

// ─── hook ─────────────────────────────────────────────────────────────────────

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>');
  return ctx;
}

// ─── role guards ─────────────────────────────────────────────────────────────

/**
 * Returns true if the current user has at least one of the provided roles.
 */
export function useHasRole(...roles: string[]): boolean {
  const { user } = useSession();
  if (!user) return false;
  return roles.some((r) => user.roles.includes(r as never));
}

/**
 * Returns true only when the session is loaded and the user is authenticated.
 */
export function useIsAuthenticated(): boolean {
  const { user, isLoading } = useSession();
  return !isLoading && user !== null;
}
