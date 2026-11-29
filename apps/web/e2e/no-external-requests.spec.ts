import { test, expect } from '@playwright/test';

test.describe('F4-11 Privacy Promise: No External Requests', () => {
  test('verified: all network requests stay within origin or local blobs during full session', async ({ page }) => {
    const origin = new URL('http://localhost:3000').origin;
    const externalRequests: string[] = [];

    // 1. Intercept all requests
    await page.route('**', (route) => {
      const url = route.request().url();
      const urlObj = new URL(url);

      // Allowed: same origin, blob, data
      const isAllowed = 
        urlObj.origin === origin || 
        url.startsWith('blob:') || 
        url.startsWith('data:');

      if (!isAllowed) {
        externalRequests.push(url);
      }
      
      route.continue();
    });

    // 2. Perform full session
    await page.goto('/');
    
    // Create new project
    await page.click('[data-testid="btn-projects"]');
    await page.click('[data-testid="btn-new-project"]');
    await page.click('[data-testid="preset-opt-letter"]');
    await page.click('[data-testid="btn-confirm-create-project"]');

    // Add Text
    await page.click('[data-testid="btn-add-text"]');

    // Export PDF
    await page.click('[data-testid="btn-export"]');
    
    // Wait for export logic to settle (it loads fonts/libraries)
    await page.waitForTimeout(2000);

    const exportAnyway = page.locator('#export-anyway');
    if (await exportAnyway.isVisible()) {
      await exportAnyway.check();
    }

    const startExportBtn = page.getByTestId('btn-start-export');
    await expect(startExportBtn).toBeEnabled({ timeout: 10000 });
    await startExportBtn.click();

    // Success check
    await expect(page.locator('text=Ekspor Berhasil')).toBeVisible({ timeout: 20000 });

    // 3. Assert no external requests were made
    if (externalRequests.length > 0) {
      console.error('Privacy violation! External requests detected:', externalRequests);
    }
    expect(externalRequests, 'Application made external requests, violating privacy promise!').toHaveLength(0);
  });
});
