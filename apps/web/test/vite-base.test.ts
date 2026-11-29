import { describe, it, expect } from 'vitest';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

describe('F4-11 VITE_BASE Support', () => {
  it('verified: build with VITE_BASE=/studio/ produces correct asset paths in index.html', () => {
    // Run build with VITE_BASE
    execSync('VITE_BASE=/studio/ pnpm --filter @studio-hybrid/web build', { cwd: path.resolve(__dirname, '../../..') });
    
    const indexPath = path.resolve(__dirname, '../dist/index.html');
    const content = fs.readFileSync(indexPath, 'utf-8');
    
    // Check for /studio/ prefix in scripts and links
    expect(content).toContain('href="/studio/assets/');
    expect(content).toContain('src="/studio/assets/');
  });
});
