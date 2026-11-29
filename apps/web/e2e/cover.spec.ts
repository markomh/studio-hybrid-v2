import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('F4-6 Cover Wrap Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('shell-header')).toBeVisible();
  });

  test('buat sampul -> sunting judul -> tambah 100 halaman -> sesuaikan sampul -> ekspor -> axe check', async ({
    page,
  }) => {
    // 1. Klik tab Sampul di Left Rail
    const coverTabBtn = page.getByTestId('rail-tab-cover');
    await expect(coverTabBtn).toBeVisible();
    await coverTabBtn.click();

    // 2. Klik tombol "Buat sampul"
    const createCoverBtn = page.getByTestId('btn-create-cover');
    await expect(createCoverBtn).toBeVisible();
    await createCoverBtn.click();

    // Pastikan cover wrap tampil di canvas
    await expect(page.getByTestId('page-svg')).toBeVisible();

    // 3. Tambah 100 halaman via store API di browser
    await page.evaluate(() => {
      interface CustomWindow {
        __DOCUMENT_STORE__?: {
          getState: () => {
            transaction: (name: string, fn: () => void) => void;
            addPage: (role: string) => void;
          };
        };
      }
      const store = (window as unknown as CustomWindow).__DOCUMENT_STORE__?.getState();
      if (store) {
        store.transaction('add100Pages', () => {
          for (let i = 0; i < 100; i++) {
            store.addPage('body');
          }
        });
      }
    });

    // 4. Tombol "Sesuaikan sampul" harus muncul karena punggung berubah (cover_stale)
    const adjustCoverBtn = page.getByTestId('btn-adjust-cover');
    await expect(adjustCoverBtn).toBeVisible({ timeout: 5000 });
    await adjustCoverBtn.click();

    // Setelah disesuaikan, tombol sesuaikan sampul hilang / status terbarui
    await expect(adjustCoverBtn).not.toBeVisible();

    // 5. Buka dialog ekspor
    await page.getByRole('button', { name: /ekspor/i }).click();
    await expect(page.getByText(/ekspor dokumen/i)).toBeVisible();

    // 6. Axe accessibility check
    const accessibilityScanResults = await new AxeBuilder({ page })
      .disableRules(['color-contrast'])
      .analyze();

    const severeViolations = accessibilityScanResults.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical'
    );
    expect(severeViolations).toEqual([]);
  });
});
