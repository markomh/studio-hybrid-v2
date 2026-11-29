import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import fs from 'fs';
import path from 'path';
import { Footer } from '../../src/shell/Footer';

function collectTsxFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsxFiles(full));
    } else if (entry.isFile() && (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts'))) {
      results.push(full);
    }
  }
  return results;
}

describe('Story 3, 4, 5.2: Design Token Compliance & Preflight Badge Affordance', () => {
  const srcRoot = path.resolve(__dirname, '../../src');
  const coreSrcRoot = path.resolve(__dirname, '../../../../packages/core/src');
  const shellFiles = collectTsxFiles(path.join(srcRoot, 'shell'));
  const uiFiles = collectTsxFiles(path.join(srcRoot, 'ui'));
  const canvasFiles = collectTsxFiles(path.join(srcRoot, 'canvas'));
  const uiKitFiles = collectTsxFiles(path.join(srcRoot, 'ui-kit'));
  const appFile = path.join(srcRoot, 'App.tsx');
  const targetFiles = [...shellFiles, ...uiFiles];
  const allAppUiFiles = [...shellFiles, ...uiFiles, ...canvasFiles, ...uiKitFiles, appFile];
  const tokensCss = fs.readFileSync(path.join(srcRoot, 'ui/tokens.css'), 'utf8');

  it('contains zero hardcoded pixel font sizes (text-[Npx]) in app, canvas, ui-kit, shell and ui components', () => {
    const violations: string[] = [];
    for (const file of allAppUiFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const matches = content.match(/text-\[[0-9]+px\]/g);
      if (matches) {
        violations.push(`${path.relative(srcRoot, file)}: ${matches.join(', ')}`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('contains zero manual opacity modifiers on color tokens or raw Tailwind palette colors in app, canvas, ui-kit, shell and ui', () => {
    const violations: string[] = [];
    const opacityColorRegex = /var\(--color-[^)]+\)\/[0-9]+/g;
    const rawPaletteRegex =
      /\b(?:bg|text|border)-(?:gray|slate|zinc|neutral|amber|emerald|red|green|blue|yellow|indigo|violet|purple|orange|rose|teal|cyan|sky)-[0-9]+/g;

    for (const file of allAppUiFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const opacityMatches = content.match(opacityColorRegex);
      if (opacityMatches) {
        violations.push(`${path.relative(srcRoot, file)} opacity: ${opacityMatches.join(', ')}`);
      }
      const rawMatches = content.match(rawPaletteRegex);
      if (rawMatches) {
        violations.push(`${path.relative(srcRoot, file)} raw palette: ${rawMatches.join(', ')}`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('ensures every referenced --text-* token in app, canvas, ui-kit, shell and ui is defined in tokens.css', () => {
    const definedTextTokens = new Set(tokensCss.match(/--text-[a-z0-9-]+/g) || []);
    const missing: string[] = [];

    for (const file of allAppUiFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const refs = content.match(/var\((--text-[a-z0-9-]+)\)/g) || [];
      for (const ref of refs) {
        const token = ref.slice(4, -1);
        if (!definedTextTokens.has(token)) {
          missing.push(`${path.relative(srcRoot, file)}: ${token}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('renders Footer preflight badge with clear interactive affordance and semantic surface tokens', () => {
    const html = renderToString(
      <Footer
        currentPageIndex={0}
        totalPages={3}
        zoom={1}
        showGuides={false}
        isMonochrome={false}
        onPageChange={() => {}}
        onZoomChange={() => {}}
        onToggleGuides={() => {}}
        onToggleMonochrome={() => {}}
        onFitView={() => {}}
        preflightDisplay={{ status: 'issues', text: '1 galat', errors: 1, warnings: 0 }}
        onOpenPreflight={() => {}}
      />
    );

    const badgeMatch = html.match(/<button[^>]*data-testid="footer-preflight-status"[^>]*>/);
    expect(badgeMatch).not.toBeNull();
    const tag = badgeMatch![0];
    expect(tag).toContain('cursor-pointer');
    expect(tag).toContain('focus-visible:ring-2');
    expect(tag).toContain('bg-[var(--color-danger-surface)]');
    expect(tag).toContain('hover:bg-[var(--color-danger-surface-hover)]');
    expect(tag).toContain('aria-label=');
  });

  it('contains zero out-of-scale spacing utilities (2.5, 3.5, 0.2) in app, canvas, ui-kit, shell and ui', () => {
    const violations: string[] = [];
    const badSpacingRegex =
      /\b(?:p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml|gap|gap-x|gap-y|space-x|space-y)-(?:2\.5|3\.5|0\.2)\b/g;

    for (const file of allAppUiFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const matches = content.match(badSpacingRegex);
      if (matches) {
        violations.push(`${path.relative(srcRoot, file)}: ${matches.join(', ')}`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('uses radius tokens instead of raw Tailwind rounded classes in app, canvas, ui-kit, shell and ui', () => {
    const violations: string[] = [];
    const tokenizedRoundedRegex = /\brounded(?:-[a-z]+)?-\[var\(--radius-[^)]+\)\]/g;
    const rawRoundedRegex = /(?<![:'"-])\brounded(?:-(?:sm|md|lg|xl|2xl|3xl|full))?\b/g;

    for (const file of allAppUiFiles) {
      const content = fs
        .readFileSync(file, 'utf8')
        .replace(/'rounded'/g, "''")
        .replace(tokenizedRoundedRegex, '');
      const matches = content.match(rawRoundedRegex);
      if (matches) {
        violations.push(`${path.relative(srcRoot, file)}: ${matches.join(', ')}`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('forbids raw text-white, bg-black/*, raw shadow-md/shadow-inner, hardcoded z-10, and CSS fallback magic values in app, canvas, ui-kit, shell and ui', () => {
    const violations: string[] = [];
    const forbiddenRegex =
      /\btext-white\b|\bbg-black\/[0-9]+\b|(?<!-)\bshadow-inner\b|(?<!-)\bshadow-md\b|\bz-10\b|var\(--[a-z0-9-]+,\s*[^)]+\)/g;

    for (const file of allAppUiFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const matches = content.match(forbiddenRegex);
      if (matches) {
        violations.push(`${path.relative(srcRoot, file)}: ${matches.join(', ')}`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('wraps the global box-sizing/reset inside @layer base in index.css so utility padding applies', () => {
    const indexCss = fs.readFileSync(path.join(srcRoot, 'index.css'), 'utf8');
    expect(indexCss).toMatch(/@layer base\s*\{[\s\S]*\*\s*,\s*\*::before\s*,\s*\*::after[\s\S]*padding:\s*0;/);
    expect(tokensCss).toContain('--color-backdrop:');
    expect(tokensCss).toContain('--shadow-inner:');
  });

  it('supports xl modal sizing and tokenized backdrop in Dialog and applies size="xl" on ProjectsDialog', () => {
    const dialogSrc = fs.readFileSync(path.join(srcRoot, 'ui/Dialog.tsx'), 'utf8');
    const projectsSrc = fs.readFileSync(path.join(srcRoot, 'shell/projects/ProjectsDialog.tsx'), 'utf8');

    expect(dialogSrc).toContain("xl: 'sm:max-w-2xl'");
    expect(dialogSrc).toContain('bg-[var(--color-backdrop)]');
    expect(dialogSrc).toContain('px-6 pt-6 pb-3 shrink-0');
    expect(dialogSrc).toContain('px-6 pb-6 pt-1');
    expect(projectsSrc).toMatch(/<Dialog[^>]*size="xl"/);
  });

  it('has zero unresolved TODO comments across web and core source files and renders upload error alert in App.tsx', () => {
    const sourceFiles = [...allAppUiFiles, ...collectTsxFiles(coreSrcRoot)];
    const todos: string[] = [];
    for (const file of sourceFiles) {
      if (file.endsWith('.test.ts') || file.endsWith('.test.tsx')) continue;
      const content = fs.readFileSync(file, 'utf8');
      if (/\bTODO\b/.test(content)) {
        todos.push(path.basename(file));
      }
    }
    expect(todos).toEqual([]);

    const appSrc = fs.readFileSync(appFile, 'utf8');
    expect(appSrc).toContain('data-testid="upload-error-banner"');
    expect(appSrc).toContain('focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]');
    expect(targetFiles.length).toBeGreaterThan(0);
  });
});
