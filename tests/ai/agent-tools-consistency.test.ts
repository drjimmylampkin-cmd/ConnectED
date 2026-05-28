/**
 * Truthfulness guard: every tool name listed in any agent's `allowedTools`
 * must have a matching `case '<name>':` in `runAgentTool` (lib/ai/agent-tools.ts).
 *
 * Without this test the registry can silently advertise capabilities the
 * orchestrator does not implement — `agent-orchestrator.ts` iterates each
 * agent's `allowedTools` and calls `runAgentTool` for each one, which
 * throws on unknown tool names and breaks the whole agent run.
 */

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { AGENT_REGISTRY } from '@/lib/ai/agent-registry';

const ROOT = path.resolve(__dirname, '..', '..');
const AGENT_TOOLS_SOURCE = readFileSync(
  path.join(ROOT, 'lib', 'ai', 'agent-tools.ts'),
  'utf8',
);

function implementedToolNames(source: string): Set<string> {
  const names = new Set<string>();
  const re = /case\s+['"]([a-z_][a-z0-9_]*)['"]\s*:/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(source)) !== null) {
    names.add(match[1]);
  }
  return names;
}

describe('agent registry vs runAgentTool consistency', () => {
  const implemented = implementedToolNames(AGENT_TOOLS_SOURCE);

  it('runAgentTool implements at least one tool', () => {
    expect(implemented.size).toBeGreaterThan(0);
  });

  it('every allowedTools entry has a runAgentTool case', () => {
    const missing: Array<{ agent: string; tool: string }> = [];
    for (const agent of Object.values(AGENT_REGISTRY)) {
      for (const tool of agent.allowedTools) {
        if (!implemented.has(tool)) {
          missing.push({ agent: agent.key, tool });
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('registered tool surface is non-trivial (sanity check)', () => {
    // Catches the failure mode where the regex stops matching but the
    // suite reports green because every agent happens to have an empty
    // allowedTools list.
    const minimumExpected = ['academic_intelligence', 'recommendation_engine'];
    for (const tool of minimumExpected) {
      expect(implemented.has(tool)).toBe(true);
    }
  });
});
