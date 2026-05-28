import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Sweeps app/ and components/ for common signs of a UI button that
 * doesn't actually do anything in production: empty arrow onClick
 * handlers, "coming soon" placeholders, leftover `alert(` debug calls,
 * and TODO action markers.
 */

const root = process.cwd();
const SCAN_DIRS = ['app', 'components'];
const SCAN_EXTS = /\.(tsx?|jsx?)$/;

const PATTERNS: Array<{ name: string; regex: RegExp }> = [
  { name: 'empty arrow onClick', regex: /onClick=\{\(\) => \{\}\}/ },
  { name: '"coming soon" placeholder', regex: /coming soon/i },
  { name: '"TODO: action" marker', regex: /TODO:\s*action/i },
  { name: 'debug alert()', regex: /\balert\(/ },
];

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    let s: ReturnType<typeof statSync>;
    try {
      s = statSync(full);
    } catch {
      continue;
    }
    if (s.isDirectory()) {
      out.push(...walk(full));
    } else if (SCAN_EXTS.test(entry)) {
      out.push(full);
    }
  }
  return out;
}

describe('no dead UI action placeholders', () => {
  it('app/ and components/ are free of debug/placeholder action markers', () => {
    const offenders: string[] = [];
    for (const rel of SCAN_DIRS) {
      const abs = join(root, rel);
      let files: string[];
      try {
        files = walk(abs);
      } catch {
        continue;
      }
      for (const file of files) {
        const text = readFileSync(file, 'utf8');
        for (const { name, regex } of PATTERNS) {
          if (regex.test(text)) {
            offenders.push(`${file.replace(root + '/', '')} :: ${name}`);
            break;
          }
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
