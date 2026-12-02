import { describe, it, expect } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';

const root = path.resolve(__dirname, '..');

function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function relative(base: string, file: string): string {
  return path.relative(base, file).replace(/\\/g, '/');
}

function write(file: string, content = ''): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function findViolations(base: string): string[] {
  const violations: string[] = [];
  if (fs.existsSync(path.join(base, 'bun.lock'))) violations.push('bun.lock');
  if (fs.existsSync(path.join(base, 'package-lock.json'))) violations.push('package-lock.json');

  for (const file of walk(base)) {
    const rel = relative(base, file);
    if (/.*\.timestamp-[^/]*\.mjs$/.test(rel)) violations.push(rel);
    if (rel.startsWith('docs/legacy-src/') && (/\.js$/.test(rel) || /\.d\.ts$/.test(rel))) {
      violations.push(rel);
    }
    if (rel.startsWith('packages/core/src/') && !rel.includes('/test/') && !rel.includes('.test.') && fs.statSync(file).isFile()) {
      const content = fs.readFileSync(file, 'utf8');
      if (content.includes('Date.now')) violations.push(`${rel}: Date.now`);
      if (content.includes('Math.random')) violations.push(`${rel}: Math.random`);
    }
  }

  const rootPackage = path.join(base, 'package.json');
  if (fs.existsSync(rootPackage)) {
    const pkg = JSON.parse(fs.readFileSync(rootPackage, 'utf8')) as { scripts?: Record<string, string>; dependencies?: Record<string, string>; devDependencies?: Record<string, string>; peerDependencies?: Record<string, string> };
    if (JSON.stringify(pkg.scripts ?? {}).includes('npm --prefix')) violations.push('package.json: npm --prefix');
    for (const section of [pkg.dependencies, pkg.devDependencies, pkg.peerDependencies]) {
      if (section?.['@studio-hybrid/core'] && section['@studio-hybrid/core'] !== 'workspace:*') {
        violations.push('package.json: @studio-hybrid/core');
      }
    }
  }

  for (const packageFile of walk(base).filter((file) => path.basename(file) === 'package.json')) {
    const pkg = JSON.parse(fs.readFileSync(packageFile, 'utf8')) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string>; peerDependencies?: Record<string, string> };
    for (const section of [pkg.dependencies, pkg.devDependencies, pkg.peerDependencies]) {
      if (section?.['@studio-hybrid/core'] && section['@studio-hybrid/core'] !== 'workspace:*') {
        violations.push(`${relative(base, packageFile)}: @studio-hybrid/core`);
      }
    }
  }

  if (fs.existsSync(path.join(base, 'ARCHITECTURE.md'))) violations.push('ARCHITECTURE.md at root');
  if (fs.existsSync(path.join(base, 'DATA_MODEL.md'))) violations.push('DATA_MODEL.md at root');
  if (fs.existsSync(path.join(base, 'docs/tasks/F2-6-registry-puzzle.md'))) violations.push('docs/tasks/F2-6-registry-puzzle.md');
  return violations;
}

describe('F5-1a repo hygiene', () => {
  it('keeps the repository free of forbidden artifacts and package patterns', () => {
    expect(findViolations(root)).toEqual([]);
  });

  it('fails for each forbidden temporary fixture', () => {
    const fixtures: Array<[string, (base: string) => void]> = [
      ['bun.lock', (base) => write(path.join(base, 'bun.lock'))],
      ['package-lock.json', (base) => write(path.join(base, 'package-lock.json'))],
      ['timestamp .mjs', (base) => write(path.join(base, 'apps/web/vite.config.ts.timestamp-test.mjs'))],
      ['legacy js', (base) => write(path.join(base, 'docs/legacy-src/mazeGenerator.js'))],
      ['legacy d.ts', (base) => write(path.join(base, 'docs/legacy-src/mazeGenerator.d.ts'))],
      ['Date.now', (base) => write(path.join(base, 'packages/core/src/date.ts'), 'export const value = Date.now();')],
      ['Math.random', (base) => write(path.join(base, 'packages/core/src/random.ts'), 'export const value = Math.random();')],
      ['npm --prefix', (base) => write(path.join(base, 'package.json'), JSON.stringify({ scripts: { build: 'npm --prefix apps/web run build' } }))],
      ['core dependency', (base) => write(path.join(base, 'apps/web/package.json'), JSON.stringify({ dependencies: { '@studio-hybrid/core': '*' } }))],
      ['root ARCHITECTURE', (base) => write(path.join(base, 'ARCHITECTURE.md'))],
      ['root DATA_MODEL', (base) => write(path.join(base, 'DATA_MODEL.md'))],
    ];

    for (const [name, createFixture] of fixtures) {
      const base = fs.mkdtempSync(path.join(os.tmpdir(), 'f5-1a-'));
      try {
        createFixture(base);
        expect(findViolations(base), name).not.toEqual([]);
      } finally {
        fs.rmSync(base, { recursive: true, force: true });
      }
    }
  });
});
