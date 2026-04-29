/**
 * Performance utilities.
 *
 * 1. measureServerTime — time a server-side operation and add it to a response header
 * 2. withCache          — in-memory TTL cache for expensive computations
 * 3. memoize            — function memoization (LRU-style, max 100 entries)
 * 4. debounce           — client-safe debounce helper
 * 5. unstable_noStore   — re-export for opt-out of RSC caching
 */

// ─── 1. Server timing ─────────────────────────────────────────────────────────

export async function measureServerTime<T>(
  label: string,
  fn: () => Promise<T>,
): Promise<{ result: T; ms: number }> {
  const start  = performance.now();
  const result = await fn();
  const ms     = Math.round(performance.now() - start);
  return { result, ms };
}

// ─── 2. In-memory TTL cache ───────────────────────────────────────────────────

interface CacheEntry<T> { value: T; expiresAt: number }

const CACHE = new Map<string, CacheEntry<unknown>>();

export function withCache<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const entry = CACHE.get(key);
  if (entry && Date.now() < entry.expiresAt) {
    return Promise.resolve(entry.value as T);
  }
  return fn().then(value => {
    CACHE.set(key, { value, expiresAt: Date.now() + ttlMs });
    if (CACHE.size > 1000) {
      const now = Date.now();
      for (const [k, v] of CACHE) { if (v.expiresAt < now) CACHE.delete(k); }
    }
    return value;
  });
}

export function invalidateCache(keyPrefix: string): void {
  for (const key of CACHE.keys()) {
    if (key.startsWith(keyPrefix)) CACHE.delete(key);
  }
}

// ─── 3. Memoize ──────────────────────────────────────────────────────────────

export function memoize<T extends (...args: unknown[]) => unknown>(fn: T, maxSize = 100): T {
  const cache = new Map<string, unknown>();
  return ((...args: unknown[]) => {
    const key = JSON.stringify(args);
    if (cache.has(key)) return cache.get(key);
    const result = fn(...args);
    if (cache.size >= maxSize) cache.delete(cache.keys().next().value ?? '');
    cache.set(key, result);
    return result;
  }) as T;
}

// ─── 4. Debounce ──────────────────────────────────────────────────────────────

export function debounce<T extends (...args: unknown[]) => void>(fn: T, delayMs: number): T {
  let timer: ReturnType<typeof setTimeout>;
  return ((...args: unknown[]) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delayMs);
  }) as T;
}

// ─── 5. Chunk array for batch processing ─────────────────────────────────────

export function chunk<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

// ─── 6. Retry with exponential back-off ──────────────────────────────────────

export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  { maxAttempts = 3, baseDelayMs = 200 } = {},
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts - 1) {
        await new Promise(r => setTimeout(r, baseDelayMs * 2 ** attempt));
      }
    }
  }
  throw lastErr;
}
