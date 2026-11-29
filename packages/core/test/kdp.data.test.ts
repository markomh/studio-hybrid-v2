import { describe, it, expect } from 'vitest';
import { kdpData } from '../src/book/kdp-data';
import * as fs from 'fs';
import * as path from 'path';

describe('F4-1 kdp data specification and isolation', () => {
  it('contains source and valid verifiedOn ISO date string', () => {
    expect(kdpData.source).toBeDefined();
    expect(typeof kdpData.source).toBe('string');
    expect(kdpData.source.length).toBeGreaterThan(0);

    expect(kdpData.verifiedOn).toBeDefined();
    expect(typeof kdpData.verifiedOn).toBe('string');
    // ISO date format YYYY-MM-DD
    expect(/^\d{4}-\d{2}-\d{2}$/.test(kdpData.verifiedOn)).toBe(true);
  });

  it('ensures KDP constants (0.002252, 0.0025, 3.175) only appear in kdp-data.ts', () => {
    const srcDir = path.resolve(__dirname, '../src');
    const forbiddenPatterns = ['0.002252', '0.0025', '3.175'];

    function scanDir(dir: string): string[] {
      const results: string[] = [];
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          results.push(...scanDir(fullPath));
        } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
          results.push(fullPath);
        }
      }
      return results;
    }

    const allSrcFiles = scanDir(srcDir);
    const violations: { file: string; pattern: string }[] = [];

    for (const filePath of allSrcFiles) {
      if (filePath.endsWith('kdp-data.ts')) {
        continue; // Permitted file
      }

      const content = fs.readFileSync(filePath, 'utf-8');
      for (const pattern of forbiddenPatterns) {
        if (content.includes(pattern)) {
          violations.push({
            file: path.relative(srcDir, filePath),
            pattern,
          });
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
