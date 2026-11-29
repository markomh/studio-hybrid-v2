import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('F4-10 Projects Management (E2E)', () => {
  test.setTimeout(90000);

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Clear storage/indexedDB before running
    await page.evaluate(async () => {
      const dbs = await window.indexedDB.databases();
      for (const db of dbs) {
        if (db.name) window.indexedDB.deleteDatabase(db.name);
      }
    });
    await page.reload();
  });

  test('buat dua proyek → ganti nama → duplikat → hapus → pulihkan → muat ulang → keadaan bertahan; axe tanpa pelanggaran serius', async ({ page }) => {
    // 1. Open Projects dialog via File menu button in Header
    const projectsBtn = page.locator('[data-testid="btn-projects"]');
    await expect(projectsBtn).toBeVisible();
    await projectsBtn.click();

    const dialogContent = page.locator('[data-testid="projects-dialog-content"]');
    await expect(dialogContent).toBeVisible();

    // Run Axe scan on the dialog
    const accessibilityScanResults = await new AxeBuilder({ page })
      .include('[data-testid="projects-dialog-content"]')
      .analyze();
    const seriousOrCritical = accessibilityScanResults.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical'
    );
    expect(seriousOrCritical).toEqual([]);

    // 2. Buat proyek pertama (Letter)
    await page.locator('[data-testid="btn-new-project"]').click();
    await expect(page.locator('[data-testid="new-project-panel"]')).toBeVisible();
    await page.locator('[data-testid="preset-opt-letter"]').click();
    await page.locator('[data-testid="btn-confirm-create-project"]').click();

    // Dialog closes and opens the new project
    await expect(dialogContent).not.toBeVisible();

    // 3. Buat proyek kedua (6x9)
    await projectsBtn.click();
    await expect(dialogContent).toBeVisible();
    await page.locator('[data-testid="btn-new-project"]').click();
    await expect(page.locator('[data-testid="new-project-panel"]')).toBeVisible();
    await page.locator('[data-testid="preset-opt-6x9"]').click();
    await page.locator('[data-testid="btn-confirm-create-project"]').click();
    await expect(dialogContent).not.toBeVisible();

    // 4. Buka dialog proyek untuk rename, duplicate, delete, restore
    await projectsBtn.click();
    await expect(dialogContent).toBeVisible();

    // Ganti nama proyek teratas
    const firstEditBtn = page.locator('[data-testid="btn-edit-name"]').first();
    await firstEditBtn.click();
    const renameInput = page.locator('[data-testid="input-rename-project"]');
    await expect(renameInput).toBeVisible();
    await renameInput.fill('Buku Khusus');
    await renameInput.press('Enter');

    await expect(page.locator('text=Buku Khusus')).toBeVisible();

    // Duplikat proyek "Buku Khusus"
    const firstDupBtn = page.locator('[title="Duplikat"]').first();
    await firstDupBtn.click();

    // Verify copy exists
    await expect(page.locator('text=Buku Khusus (Copy)')).toBeVisible();

    // Hapus proyek "Buku Khusus" ke sampah
    const trashBtn = page.locator('[title="Hapus ke Sampah"]').first();
    await trashBtn.click();

    // Verify Tab Sampah shows the deleted item
    await page.locator('[data-testid="tab-trash"]').click();
    await expect(page.locator('text=Pulihkan')).toBeVisible();

    // Pulihkan dari sampah
    const restoreBtn = page.locator('[data-testid^="btn-restore-"]').first();
    await restoreBtn.click();

    // Kembali ke tab Semua Proyek
    await page.locator('[data-testid="tab-projects"]').click();
    await expect(page.locator('text=Buku Khusus')).toBeVisible();

    // 5. Muat ulang halaman (reload) dan pastikan keadaan bertahan
    await page.reload();
    await projectsBtn.click();
    await expect(dialogContent).toBeVisible();

    // Verify persisted projects
    await expect(page.locator('text=Buku Khusus')).toBeVisible();
    await expect(page.locator('text=Buku Khusus (Copy)')).toBeVisible();
  });
});
