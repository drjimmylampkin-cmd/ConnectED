/**
 * Every AI route that calls a real provider must persist an AIRun row so
 * the run is auditable. Either the route itself or the lib module it
 * delegates to must reference createAIRun / completeAIRun / failAIRun (or
 * a direct db.aIRun.create). This test pins that contract by scanning
 * the source files.
 *
 * /api/ai/agents/run is exempt: agent invocations are persisted to the
 * AIAgentRun table, not AIRun, by lib/ai/agent-orchestrator.ts.
 */

import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');

interface RoutePersistence {
  label: string;
  routePath: string;
  /** Extra files that may carry the persistence on behalf of the route. */
  libPaths: string[];
}

const ROUTES: RoutePersistence[] = [
  {
    label: '/api/ai/tutor',
    routePath: 'app/api/ai/tutor/route.ts',
    libPaths: ['lib/ai/tutor-engine.ts'],
  },
  {
    label: '/api/ai/essay',
    routePath: 'app/api/ai/essay/route.ts',
    libPaths: [],
  },
  {
    label: '/api/ai/risk-summary',
    routePath: 'app/api/ai/risk-summary/route.ts',
    libPaths: [],
  },
  {
    label: '/api/ai/parent-communication',
    routePath: 'app/api/ai/parent-communication/route.ts',
    libPaths: ['lib/ai/parent-communication.ts'],
  },
];

const PERSISTENCE_RE = /createAIRun|completeAIRun|failAIRun|db\.aIRun\.(create|update)|from\s+['"]@\/lib\/ai\/run-log/;

function readIfExists(rel: string): string | null {
  const full = path.join(ROOT, rel);
  return existsSync(full) ? readFileSync(full, 'utf8') : null;
}

describe('AI routes persist AIRun for auditing', () => {
  for (const route of ROUTES) {
    it(`${route.label} writes an AIRun row (route or delegate)`, () => {
      const sources = [route.routePath, ...route.libPaths]
        .map((rel) => ({ rel, content: readIfExists(rel) }))
        .filter((entry) => entry.content !== null);

      // Skip the assertion entirely if the route file does not exist
      // (e.g. /api/ai/essay was removed). The contract is "if it exists,
      // it must persist".
      if (!readIfExists(route.routePath)) return;

      const wired = sources.some((entry) => PERSISTENCE_RE.test(entry.content!));
      expect(
        wired,
        `${route.label} must reference createAIRun/completeAIRun/failAIRun ` +
          `or db.aIRun.create. Checked: ${sources.map((s) => s.rel).join(', ')}`,
      ).toBe(true);
    });
  }

  it('lib/ai/run-log.ts is the canonical AIRun helper module', () => {
    const content = readIfExists('lib/ai/run-log.ts');
    expect(content).not.toBeNull();
    expect(content!).toMatch(/export\s+async\s+function\s+createAIRun/);
    expect(content!).toMatch(/export\s+async\s+function\s+completeAIRun/);
    expect(content!).toMatch(/export\s+async\s+function\s+failAIRun/);
  });

  it('createAIRun accepts a promptVersion and persists it under provenance', () => {
    const content = readIfExists('lib/ai/run-log.ts');
    expect(content).not.toBeNull();
    expect(content!).toMatch(/promptVersion\?\s*:\s*string/);
    expect(content!).toMatch(/promptVersion:\s*input\.promptVersion\s*\?\?\s*['"]unversioned['"]/);
  });

  it('each persisted AI surface records a promptVersion', () => {
    const sources: Array<{ label: string; file: string; expected: RegExp }> = [
      { label: 'tutor', file: 'lib/ai/tutor-engine.ts', expected: /promptVersion:\s*['"]tutor-v1['"]/ },
      { label: 'essay', file: 'app/api/ai/essay/route.ts', expected: /promptVersion:\s*['"]essay-feedback-v1['"]/ },
      { label: 'risk-summary', file: 'app/api/ai/risk-summary/route.ts', expected: /promptVersion:\s*['"]risk-summary-v1['"]/ },
      { label: 'parent-communication', file: 'lib/ai/parent-communication.ts', expected: /promptVersion:\s*['"]parent-communication-v1['"]/ },
    ];
    for (const src of sources) {
      const content = readIfExists(src.file);
      expect(content, `${src.label}: ${src.file} not readable`).not.toBeNull();
      expect(content!, `${src.label} must record a promptVersion`).toMatch(src.expected);
    }
  });
});
