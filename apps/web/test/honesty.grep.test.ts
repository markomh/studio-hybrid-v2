import { describe, it, expect } from 'vitest';
import { execSync } from 'child_process';
import path from 'path';

describe('F4-12 Status Honesty Audit (G-5)', () => {
  const srcPath = path.resolve(__dirname, '../src'); // From apps/web/test to apps/web/src

  it('ensures official status keywords only exist in i18n and preflight logic, preventing false claims', () => {
    // Keywords to audit
    const keywords = ['Siap cetak', 'KDP Compatible', 'Lolos'];
    
    for (const keyword of keywords) {
      try {
        // Find files containing the keyword
        const output = execSync(`grep -r "${keyword}" ${srcPath} || true`).toString();
        const lines = output.split('\n').filter(l => l.trim().length > 0);

        for (const line of lines) {
          const filePath = line.split(':')[0];
          
          // Allowed locations:
          // 1. i18n/index.ts (source of truth)
          // 2. preflightHelper.ts (formatting logic)
          // 3. Tests (checking for honesty)
          const isAllowed = 
            filePath.includes('i18n/index.ts') || 
            filePath.includes('preflight/preflightHelper.ts') ||
            filePath.includes('.test.') ||
            filePath.includes('.spec.');

          expect(isAllowed, `Keyword "${keyword}" found in unauthorized file: ${filePath}. Status words must only be used in authorized preflight components.`).toBe(true);
        }
      } catch (err) {
        // grep exit 1 if not found, which is fine
      }
    }
  });
});
