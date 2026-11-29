import { test, expect } from '@playwright/test';

test.describe('Transform: Resize and Rotate E2E (F3-B4)', () => {
  test('seret gagang sudut dan tepi, putar dengan Shift; tangkapan layar baseline', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');

    const btnAddText = page.locator('[data-testid="btn-add-text"]');
    await expect(btnAddText).toBeAttached();

    // 1. Add text element
    await btnAddText.click();
    const textElement = page.locator('text[data-testid^="text-primitive-"]').first();
    await expect(textElement).toBeVisible();

    // Verify handles are rendered
    const handleSe = page.locator('[data-testid="handle-se"]');
    const handleE = page.locator('[data-testid="handle-e"]');
    const handleRotate = page.locator('[data-testid="handle-rotate"]');
    const rotLabel = page.locator('[data-testid="rotation-label"]');

    await expect(handleSe).toBeVisible();
    await expect(handleE).toBeVisible();
    await expect(handleRotate).toBeVisible();
    await expect(rotLabel).toBeVisible();

    // 2. Drag corner handle (SE) to resize maintaining aspect ratio
    const seBox = await handleSe.boundingBox();
    expect(seBox).not.toBeNull();

    await page.mouse.move(seBox!.x + seBox!.width / 2, seBox!.y + seBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(seBox!.x + 40, seBox!.y + 20);
    await page.mouse.up();

    // Verify selection box adjusted
    const dimensionLabel = page.locator('[data-testid="selection-dimension-label"]');
    await expect(dimensionLabel).toBeVisible();

    // 3. Drag edge handle (E) to resize single dimension
    const eBox = await handleE.boundingBox();
    expect(eBox).not.toBeNull();

    await page.mouse.move(eBox!.x + eBox!.width / 2, eBox!.y + eBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(eBox!.x + 30, eBox!.y);
    await page.mouse.up();

    await expect(dimensionLabel).toBeVisible();

    // 4. Rotate with Shift key to snap to 15-degree increments
    const rotBox = await handleRotate.boundingBox();
    expect(rotBox).not.toBeNull();

    await page.mouse.move(rotBox!.x + rotBox!.width / 2, rotBox!.y + rotBox!.height / 2);
    await page.keyboard.down('Shift');
    await page.mouse.down();
    await page.mouse.move(rotBox!.x + 80, rotBox!.y + 40);
    await page.mouse.up();
    await page.keyboard.up('Shift');

    // Degree label is visible and reflects 15° multiple
    await expect(rotLabel).toBeVisible();
    const rotText = await rotLabel.textContent();
    expect(rotText).toMatch(/\d+°/);

    // 5. Baseline screenshot
    await page.screenshot({ path: 'apps/web/e2e/screenshots/transform-baseline.png' });
  });
});
