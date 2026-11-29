import { test, expect } from '@playwright/test';

test.describe('Selection and Bounding Box E2E (F3-B3)', () => {
  test('klik, Shift+klik, marquee, klik kosong, Esc, dan tangkapan layar baseline', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');

    const btnAddText = page.locator('[data-testid="btn-add-text"]');
    await expect(btnAddText).toBeAttached();

    // 1. Add first text element
    await btnAddText.click();
    const firstText = page.locator('[data-testid="text-primitive-0"]');
    await expect(firstText).toBeVisible();

    // Verify first element selection box appears
    const selectionBox = page.locator('[data-testid="selection-box"]');
    await expect(selectionBox).toBeVisible();

    const dimensionLabel = page.locator('[data-testid="selection-dimension-label"]');
    await expect(dimensionLabel).toBeVisible();

    const statusRegion = page.locator('[data-testid="selection-status"]');
    await expect(statusRegion).toHaveText('1 objek dipilih');

    // 2. Add second text element
    await btnAddText.click();
    const secondText = page.locator('[data-testid="text-primitive-1"]');
    await expect(secondText).toBeVisible();

    // 3. Click to select first element
    await firstText.click();
    await expect(statusRegion).toHaveText('1 objek dipilih');

    // 4. Shift+click on second text element to multi-select
    await secondText.click({ modifiers: ['Shift'] });
    await expect(statusRegion).toHaveText('2 objek dipilih');
    await expect(selectionBox).toBeVisible();

    // 5. Click empty area on canvas to clear selection
    const workspace = page.locator('[data-testid="shell-canvas-workspace"]');
    await workspace.click({ position: { x: 50, y: 50 } });
    await expect(selectionBox).not.toBeVisible();
    await expect(statusRegion).toHaveText('0 objek dipilih');

    // 6. Marquee drag across elements
    const pageSvg = page.locator('[data-testid="page-svg"]');
    const svgBox = await pageSvg.boundingBox();
    expect(svgBox).not.toBeNull();

    // Drag marquee covering elements
    await page.mouse.move(svgBox!.x + 10, svgBox!.y + 10);
    await page.mouse.down();
    await page.mouse.move(svgBox!.x + 350, svgBox!.y + 350);
    await page.mouse.up();

    // Elements intersected by marquee are selected
    await expect(selectionBox).toBeVisible();

    // 7. Press Escape key to clear selection
    await page.keyboard.press('Escape');
    await expect(selectionBox).not.toBeVisible();
    await expect(statusRegion).toHaveText('0 objek dipilih');

    // 8. Baseline screenshot
    await page.screenshot({ path: 'apps/web/e2e/screenshots/selection-baseline.png' });
  });
});
