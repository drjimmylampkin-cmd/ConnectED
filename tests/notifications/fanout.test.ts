import { describe, it, expect } from 'vitest';
import { dedupe, snippet } from '@/lib/notifications/fanout';

describe('fanout.dedupe', () => {
  it('removes nulls, undefineds, and empty strings', () => {
    expect(dedupe(['a', null, 'b', undefined, '', 'a'])).toEqual(['a', 'b']);
  });

  it('preserves first-seen order', () => {
    expect(dedupe(['c', 'a', 'b', 'a', 'c'])).toEqual(['c', 'a', 'b']);
  });

  it('returns empty array for empty input', () => {
    expect(dedupe([])).toEqual([]);
    expect(dedupe([null, undefined, ''])).toEqual([]);
  });
});

describe('fanout.snippet', () => {
  it('passes short strings through untouched', () => {
    expect(snippet('hello')).toBe('hello');
  });

  it('collapses internal whitespace', () => {
    expect(snippet('  hello   world  ')).toBe('hello world');
  });

  it('truncates with ellipsis at the configured max', () => {
    const long = 'a'.repeat(200);
    const out  = snippet(long, 50);
    expect(out.length).toBe(50);
    expect(out.endsWith('…')).toBe(true);
  });

  it('does not truncate when length matches the cap exactly', () => {
    const exact = 'a'.repeat(140);
    expect(snippet(exact)).toBe(exact);
  });
});
