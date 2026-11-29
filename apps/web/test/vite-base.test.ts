import { describe, it, expect } from 'vitest';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

describe('F4-11 VITE_BASE Support', () => {
  it('verified: build with VITE_BASE=/studio/ produces correct asset paths in index.html', () => {
    execSync('pnpm --filter @studio-hybrid/web build', {
      cwd: path.resolve(__dirname, '../../..'),
      env: {
        ...process.env,
        VITE_BASE: '/studio/',
      },
    });

    const indexPath = path.resolve(__dirname, '../dist/index.html');
    const content = fs.readFileSync(indexPath, 'utf-8');

    expect(content).toContain('href="/studio/assets/');
    expect(content).toContain('src="/studio/assets/');
  });
});
