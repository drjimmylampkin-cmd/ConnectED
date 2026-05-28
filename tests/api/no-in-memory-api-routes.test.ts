import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');
const API_DIR = path.join(ROOT, 'app', 'api');

const FORBIDDEN_PATTERNS: RegExp[] = [
  /from\s+['"]@\/lib\/data(\/|['"])/,
  /from\s+['"]\.\.\/\.\.\/.*lib\/data(\/|['"])/,
];

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      out.push(...walk(fullPath));
    } else if (entry.endsWith('.ts') || entry.endsWith('.tsx')) {
      out.push(fullPath);
    }
  }
  return out;
}

describe('API routes do not use lib/data in-memory storage', () => {
  it('no production route imports from @/lib/data', () => {
    const offenders: string[] = [];
    for (const file of walk(API_DIR)) {
      const content = readFileSync(file, 'utf8');
      if (FORBIDDEN_PATTERNS.some((re) => re.test(content))) {
        offenders.push(path.relative(ROOT, file));
      }
    }
    expect(offenders).toEqual([]);
  });
});
