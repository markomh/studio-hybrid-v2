import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('F4-11 Security Headers & CSP', () => {
  const headersPath = path.resolve(__dirname, '../public/_headers');

  it('contains the correct security headers and strict CSP directives', () => {
    const content = fs.readFileSync(headersPath, 'utf-8');

    // CSP Directives check
    expect(content).toContain("Content-Security-Policy: default-src 'self'");
    expect(content).toContain("img-src 'self' blob: data:");
    expect(content).toContain("style-src 'self' 'unsafe-inline'");
    expect(content).toContain("script-src 'self'");
    expect(content).toContain("font-src 'self'");
    expect(content).toContain("connect-src 'self'");
    expect(content).toContain("worker-src 'self' blob:");
    expect(content).toContain("frame-ancestors 'none'");

    // Security best practices
    expect(content).toContain('X-Content-Type-Options: nosniff');
    expect(content).toContain('Referrer-Policy: no-referrer');

    // Strict prohibition
    expect(content).not.toContain("'unsafe-eval'");
  });
});
