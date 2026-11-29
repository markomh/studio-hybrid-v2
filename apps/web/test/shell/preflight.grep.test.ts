import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

function findFiles(dir: string, ext: string[]): string[] {
  let results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      if (file !== 'node_modules' && file !== '.git' && file !== 'dist' && file !== 'docs') {
        results = results.concat(findFiles(fullPath, ext));
      }
    } else {
      if (ext.some((e) => file.endsWith(e))) {
        results.push(fullPath);
      }
    }
  }
  return results;
}

describe('F4-4 preflight codebase grep cleanliness', () => {
  it('ensures "Lolos Preflight" does not appear anywhere in the codebase', () => {
    const root = path.resolve(__dirname, '../../../../');
    const files = [
      ...findFiles(path.join(root, 'apps'), ['.ts', '.tsx', '.js']),
      ...findFiles(path.join(root, 'packages'), ['.ts', '.tsx', '.js']),
    ];

    const matches: string[] = [];
    for (const f of files) {
      if (f.endsWith('preflight.grep.test.ts')) continue;
      const content = fs.readFileSync(f, 'utf8');
      if (content.includes('Lolos ' + 'Preflight')) {
        matches.push(f);
      }
    }

    expect(matches).toEqual([]);
  });

  it('ensures "Siap cetak" only appears in the authorized status component, helper, i18n, and tests', () => {
    const root = path.resolve(__dirname, '../../../../');
    const files = [
      ...findFiles(path.join(root, 'apps'), ['.ts', '.tsx']),
      ...findFiles(path.join(root, 'packages'), ['.ts', '.tsx']),
    ];

    const authorizedRelativePaths = [
      'apps/web/src/shell/preflight/preflightHelper.ts',
      'apps/web/src/shell/Footer.tsx',
      'apps/web/src/shell/inspector/PreflightCard.tsx',
      'apps/web/src/i18n/index.ts',
      'apps/web/test/shell/preflight.status.test.tsx',
      'apps/web/test/shell/preflight.grep.test.ts',
      'apps/web/test/honesty.grep.test.ts',
      'apps/web/e2e/preflight.spec.ts',
    ];

    const unauthorizedMatches: string[] = [];
    for (const f of files) {
      const relative = path.relative(root, f).replace(/\\/g, '/');
      const isAuthorized = authorizedRelativePaths.some((auth) => relative.endsWith(auth));
      if (!isAuthorized) {
        const content = fs.readFileSync(f, 'utf8');
        if (content.includes('Siap cetak')) {
          unauthorizedMatches.push(relative);
        }
      }
    }

    expect(unauthorizedMatches).toEqual([]);
  });
});
