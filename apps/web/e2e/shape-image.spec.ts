import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

test.describe('Shapes and Images E2E (F3-B7)', () => {
  test('upload image, persist on reload, export PDF, and add shapes', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    // 1. Upload PNG
    const pngPath = path.join('/tmp', 'test-600x400.png');
    // Minimal 1x1 red PNG for simplicity, but we'll use it as "600x400" conceptually or just test it uploads
    const pngBuffer = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
      0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
      0xde, 0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63, 0xf8, 0xff, 0xff, 0x3f,
      0x00, 0x05, 0xfe, 0x02, 0xfe, 0xdc, 0x44, 0x74, 0x06, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e,
      0x44, 0xae, 0x42, 0x60, 0x82,
    ]);
    fs.writeFileSync(pngPath, pngBuffer);

    // Click "Gambar" in elements panel (assuming it's there)
    // Or just trigger the hidden input directly
    await page.setInputFiles('[data-testid="hidden-file-input"]', pngPath);

    // Verify image element is added
    const imageElement = page.locator('[data-testid^="image-primitive-"]');
    await expect(imageElement).toBeVisible();

    // 2. Reload page and verify it persists (Dexie + Autosave)
    await page.reload();
    await expect(imageElement).toBeVisible();

    // 3. Add Shapes from Panel
    // Categorized automatically from registry
    const shapesTab = page.locator('button:has-text("Elemen")');
    await shapesTab.click();
    
    // Look for shape palette items
    const rectBtn = page.locator('[data-testid="palette-item-shape-rect"]');
    await expect(rectBtn).toBeVisible();
    await rectBtn.click();
    
    const rectElement = page.locator('[data-testid^="rect-primitive-"]');
    await expect(rectElement).toBeVisible();

    const ellipseBtn = page.locator('[data-testid="palette-item-shape-ellipse"]');
    await expect(ellipseBtn).toBeVisible();
    await ellipseBtn.click();
    
    const ellipseElement = page.locator('[data-testid^="ellipse-primitive-"]');
    await expect(ellipseElement).toBeVisible();

    // 4. Export PDF (mock download or just trigger)
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('[data-testid="btn-export-pdf"]').click(),
    ]);
    expect(download.suggestedFilename()).toContain('.pdf');

    // 5. Cleanup
    fs.unlinkSync(pngPath);
  });

  test('rejects invalid files', async ({ page }) => {
    await page.goto('/');

    const txtPath = path.join('/tmp', 'fake.png');
    fs.writeFileSync(txtPath, 'Not a PNG');

    await page.setInputFiles('[data-testid="hidden-file-input"]', txtPath);
    
    // Should show no new image element
    const imageElement = page.locator('[data-testid^="image-primitive-"]');
    await expect(imageElement).not.toBeVisible();

    fs.unlinkSync(txtPath);
  });
});
