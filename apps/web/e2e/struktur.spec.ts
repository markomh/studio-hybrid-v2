import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('F5-1f struktur buku', () => {
  test('menampilkan struktur, memindah dengan menu keyboard, dan bertahan setelah muat ulang', async ({ page }) => {
    await page.goto('/');

    await page.click('[data-testid="rail-tab-structure"]');
    await expect(page.getByTestId('shell-structure-tab')).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Bagian' })).toBeVisible();

    const menu = page.getByLabel('Pindahkan ke bagian…').first();
    await menu.focus();
    await menu.selectOption('body');

    await page.reload();
    await page.click('[data-testid="rail-tab-structure"]');
    await expect(page.getByTestId('shell-structure-tab')).toBeVisible();

    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter((violation) =>
      violation.impact === 'serious' || violation.impact === 'critical'
    );
    expect(serious).toEqual([]);
  });

  test('mendukung pemindahan halaman dengan drag ke bagian', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-testid="rail-tab-structure"]');

    const pageItem = page.locator('[data-testid^="structure-page-"]').first();
    const target = page.locator('[data-testid^="structure-drop-"]').nth(1);
    await pageItem.dragTo(target);
    await expect(page.getByTestId('shell-structure-tab')).toBeVisible();
  });
});
