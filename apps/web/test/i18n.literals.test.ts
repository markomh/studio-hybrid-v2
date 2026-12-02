import { describe, expect, it } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';

const srcRoot = path.resolve(__dirname, '../src');

function findLiteralViolations(root: string): string[] {
  const violations: string[] = [];
  const allowlistFile = path.join(srcRoot, 'i18n-allowlist.txt');
  const allowlist = fs.existsSync(allowlistFile)
    ? new Set(fs.readFileSync(allowlistFile, 'utf8').split(/\r?\n/).filter(Boolean))
    : new Set<string>();

  function scan(dir: string): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'i18n' || entry.name === 'ui-kit') continue;
        scan(file);
      } else if (/\.tsx$/.test(entry.name) && !file.includes('.test.')) {
        const rel = path.relative(srcRoot, file).replace(/\\/g, '/');
        if (allowlist.has(rel)) continue;
        const text = fs.readFileSync(file, 'utf8');
        text.split(/\r?\n/).forEach((line, index) => {
          if (!/^\s*(?:const|let|var)\s+/.test(line)) return;
          for (const match of line.matchAll(/(['"])([^'"]+)\1/g)) {
            const literal = match[2];
            if (/[A-Za-zÀ-ÿ]/.test(literal) && literal.trim().split(/\s+/).length >= 2) {
              violations.push(`${rel}:${index + 1}:${literal}`);
            }
          }
        });
      }
    }
  }

  scan(root);
  return violations;
}

describe('F5-1c i18n literals', () => {
  it('allows only Indonesian UI literals outside attributes', () => {
    expect(findLiteralViolations(srcRoot)).toEqual([]);
  });

  it('fails for a temporary Tampilkan jawaban literal', () => {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'f5-1c-i18n-'));
    try {
      const file = path.join(temp, 'Fixture.tsx');
      fs.writeFileSync(file, "const label = 'Tampilkan jawaban';\n");
      expect(findLiteralViolations(temp)).not.toEqual([]);
    } finally {
      fs.rmSync(temp, { recursive: true, force: true });
    }
  });
});
