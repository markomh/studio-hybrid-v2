import { test, expect } from '@playwright/test';

test.describe('F4-7 Batch Generator', () => {
  test.setTimeout(120000); // 120s for slow environments
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('buat 20 labirin (default) → thumbnail → PDF → Undo', async ({ page }) => {
    // 1. Open Pages Tab
    await page.click('button[title="Halaman"]');
    await expect(page.getByTestId('shell-pages-tab')).toBeVisible();
    
    // 2. Open Batch Dialog
    await page.click('button:has-text("Batch")');
    await expect(page.locator('text=Generator Batch Puzzle')).toBeVisible();

    // 3. Configure: Use defaults (20 pages, Mixed)
    // Wait for animations
    await page.waitForTimeout(1000);

    // Change title
    await page.fill('input[placeholder="Contoh: Labirin"]', 'Batch Test');

    // 4. Generate
    await page.click('button:has-text("Buat Sekarang")');

    // 5. Verify 20 new pages added
    await expect(page.locator('text=Daftar Halaman (21)')).toBeVisible({ timeout: 15000 });

    // 6. Check if the last page exists in list
    await expect(page.locator('text=Halaman 21')).toBeVisible();

    // 7. Export PDF
    await page.click('[data-testid="btn-export"]');
    await expect(page.locator('text=Ekspor Dokumen')).toBeVisible();

    // Wait for Export button to be enabled or Checkbox to appear
    const startBtn = page.getByTestId('btn-start-export');
    const anywayCheckbox = page.getByTestId('checkbox-export-anyway');
    
    // Polling wait for preflight to settle
    await expect(async () => {
      const isEnabled = await startBtn.isEnabled();
      const isCheckboxVisible = await anywayCheckbox.isVisible();
      expect(isEnabled || isCheckboxVisible).toBeTruthy();
    }).toPass({ timeout: 10000 });

    if (await anywayCheckbox.isVisible()) {
      await anywayCheckbox.check();
    }
    
    await expect(startBtn).toBeEnabled();
    await startBtn.click();

    // 8. Wait for success
    await expect(page.locator('text=Ekspor Berhasil')).toBeVisible({ timeout: 90000 });
    await page.click('button:has-text("Selesai")');

    // 9. Undo
    await page.click('[data-testid="btn-undo"]');

    // 10. Verify back to 1 page
    await expect(page.locator('text=Daftar Halaman (1)')).toBeVisible();
    await expect(page.locator('text=Halaman 21')).not.toBeVisible();
  });
});
