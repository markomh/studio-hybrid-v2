import { test, expect } from '@playwright/test';

test.describe('F4-11 CSP Compliance', () => {
  test('verified: no CSP violations reported in console during load', async ({ page }) => {
    const violations: string[] = [];
    
    page.on('console', msg => {
      if (msg.text().includes('Content Security Policy') || msg.text().includes('CSP')) {
        violations.push(msg.text());
      }
    });

    await page.goto('/');
    
    // Wait for everything to load
    await page.waitForTimeout(2000);
    
    if (violations.length > 0) {
      console.error('CSP violations detected:', violations);
    }
    expect(violations, 'Application has CSP violations!').toHaveLength(0);
  });
});
