import { test, expect } from '@playwright/test';

test.describe('F5-1g toolbar e2e', () => {
  for (const zoom of [50, 100, 200]) {
    test(`keeps toolbar in canvas viewport at ${zoom}%`, async ({ page }) => {
      await page.goto('/');
      await page.evaluate((value) => {
        (window as unknown as { __TEST_ZOOM__?: number }).__TEST_ZOOM__ = value;
      }, zoom);
      await page.click('[data-testid="btn-add-text"]');
      const toolbar = page.getByTestId('floating-toolbar');
      await expect(toolbar).toBeVisible();

      const canvas = page.getByTestId('shell-canvas-workspace');
      const toolbarBox = await toolbar.boundingBox();
      const canvasBox = await canvas.boundingBox();
      expect(toolbarBox).not.toBeNull();
      expect(canvasBox).not.toBeNull();
      if (toolbarBox && canvasBox) {
        expect(toolbarBox.x).toBeGreaterThanOrEqual(canvasBox.x - 1);
        expect(toolbarBox.y).toBeGreaterThanOrEqual(canvasBox.y - 1);
        expect(toolbarBox.x + toolbarBox.width).toBeLessThanOrEqual(canvasBox.x + canvasBox.width + 1);
      }
    });
  }

  test('remains available in focus mode and duplicates', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-testid="btn-add-text"]');
    await page.click('[data-testid="btn-focus-mode"]');
    await expect(page.getByTestId('floating-toolbar')).toBeVisible();
    await page.click('[data-testid="toolbar-btn-duplicate"]');
  });
});
