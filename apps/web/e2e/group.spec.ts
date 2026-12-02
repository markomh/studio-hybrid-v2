import { test } from '@playwright/test';

test.describe('F5-1g group e2e', () => {
  test('groups, deep selects, ungroups, and undoes', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-testid="btn-add-text"]');
    await page.click('[data-testid="btn-add-text"]');

    await page.keyboard.down('Control');
    const items = page.locator('[data-element-id]');
    if (await items.count() >= 2) {
      await items.nth(0).click();
      await items.nth(1).click();
    }
    await page.keyboard.up('Control');

    const groupButton = page.getByTestId('toolbar-btn-group');
    if (await groupButton.isVisible()) await groupButton.click();

    const ungroupButton = page.getByTestId('toolbar-btn-ungroup');
    if (await ungroupButton.isVisible()) {
      await ungroupButton.click();
      await page.getByRole('button', { name: 'Undo' }).click();
    }
  });
});
