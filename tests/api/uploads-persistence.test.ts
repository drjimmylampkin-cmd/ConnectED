import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');

function read(rel: string): string {
  return readFileSync(path.join(ROOT, rel), 'utf8');
}

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const s = statSync(full);
    if (s.isDirectory()) out.push(...walk(full));
    else if (entry.endsWith('.ts') || entry.endsWith('.tsx')) out.push(full);
  }
  return out;
}

describe('upload route persistence', () => {
  const routeSource = read('app/api/uploads/route.ts');

  it('delegates to the storage adapter (no phantom bytes)', () => {
    expect(routeSource).toMatch(/getStorageAdapter\s*\(/);
    expect(routeSource).toMatch(/storage\.put\s*\(/);
  });

  it('records the persisted file in UploadedFile', () => {
    expect(routeSource).toMatch(/db\.uploadedFile\.create/);
    expect(routeSource).toMatch(/storageProvider:\s*putResult\.provider/);
    expect(routeSource).toMatch(/storageKey:\s*putResult\.storageKey/);
  });

  it('returns a retrievable URL (provider URL or /api/uploads/<id>)', () => {
    expect(routeSource).toMatch(/`\/api\/uploads\/\$\{row\.id\}`/);
  });

  it('enforces a mime-type allowlist and magic-byte sniff', () => {
    expect(routeSource).toMatch(/ALLOWED_MIME_TYPES/);
    expect(routeSource).toMatch(/magicMatches\s*\(/);
  });

  it('GET /api/uploads/:id reads from UploadedFile', () => {
    const getSource = read('app/api/uploads/[id]/route.ts');
    expect(getSource).toMatch(/db\.uploadedFile\.findUnique|db\.uploadedFile\.findFirst/);
  });

  it('no upload code path stores phantom or mock keys', () => {
    const offenders: string[] = [];
    for (const file of walk(path.join(ROOT, 'app', 'api', 'uploads'))) {
      const content = readFileSync(file, 'utf8');
      if (/mockKey|phantom|\/uploads\/\$\{mock/.test(content)) {
        offenders.push(path.relative(ROOT, file));
      }
    }
    expect(offenders).toEqual([]);
  });
});
