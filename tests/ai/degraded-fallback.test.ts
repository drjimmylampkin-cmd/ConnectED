/**
 * Contract: when the primary AI provider fails and a later provider in
 * the fallback chain produces the response, the `degraded` flag on
 * `AIProviderResponse` must be set, and every AI route that persists an
 * AIRun must include that flag in the persisted provenance.
 *
 * This is a static-source test — it pins the type and the route
 * wiring without invoking a live provider.
 */

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');

function read(rel: string): string {
  return readFileSync(path.join(ROOT, rel), 'utf8');
}

describe('AI provider degraded-fallback flag', () => {
  const providerSource = read('lib/ai/provider.ts');

  it('AIProviderResponse declares a degraded flag', () => {
    expect(providerSource).toMatch(/AIProviderResponse[\s\S]*?degraded\s*:\s*boolean/);
  });

  it('generateValidatedJson sets degraded = true for non-primary providers', () => {
    // Loop index > 0 indicates a fallback succeeded.
    expect(providerSource).toMatch(/const\s+degraded\s*=\s*i\s*>\s*0/);
    expect(providerSource).toMatch(/return\s*\{\s*\.\.\.response,\s*output,\s*degraded\s*\}/);
  });

  const ROUTES_THAT_PERSIST_DEGRADED: Array<{ label: string; file: string }> = [
    { label: 'tutor', file: 'lib/ai/tutor-engine.ts' },
    { label: 'essay', file: 'app/api/ai/essay/route.ts' },
    { label: 'risk-summary', file: 'app/api/ai/risk-summary/route.ts' },
    { label: 'parent-communication', file: 'lib/ai/parent-communication.ts' },
  ];

  for (const route of ROUTES_THAT_PERSIST_DEGRADED) {
    it(`${route.label} writes degraded into AIRun provenance`, () => {
      const source = read(route.file);
      expect(source).toMatch(/degraded:\s*response\.degraded/);
    });
  }
});
