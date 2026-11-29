import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

interface E2EStore {
  getState: () => {
    setDocument: (doc: unknown) => void;
    runPreflight: () => void;
    updateElement: (pageId: string, elementId: string, updates: Record<string, unknown>) => void;
  };
}

test.describe('F4-4 Preflight UI & Remediation Flow', () => {
  test('documents with placeholder text show error in footer -> click -> fix -> ready -> modify -> stale; axe accessible', async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');

    // 1. Seed a 24-page document with 1 placeholder text on cover (page 1)
    await page.evaluate(() => {
      const store = (window as unknown as { __DOCUMENT_STORE__: E2EStore }).__DOCUMENT_STORE__;
      const pages = [];

      for (let i = 1; i <= 24; i++) {
        pages.push({
          id: `p-${i}`,
          role: i === 1 ? 'cover' : 'body',
          elements: [
            {
              id: `text-${i}`,
              type: 'text',
              x: 30,
              y: 30,
              w: 80,
              h: 20,
              rotation: 0,
              opacity: 1,
              locked: false,
              hidden: false,
              text: i === 1 ? 'Judul Halaman' : `Halaman ${i} Konten Kustom`,
              placeholder: i === 1,
              fontFamily: 'sans',
              fontSizePt: 12,
              lineHeight: 1.2,
              letterSpacingPt: 0,
              bold: false,
              italic: false,
              underline: false,
              caps: false,
              align: 'left',
              color: '#000000',
            },
          ],
        });
      }

      store.getState().setDocument({
        id: 'doc-preflight-e2e',
        schemaVersion: 1,
        meta: {
          name: 'Buku Preflight E2E',
          trim: { widthMm: 152.4, heightMm: 228.6, preset: '6x9' },
          bleedMm: 3.175,
          margins: { topMm: 12.7, bottomMm: 12.7, insideMm: 12.7, outsideMm: 12.7 },
          colorMode: 'black_white',
          paper: 'white',
          pageNumbers: { style: 'arabic', start: 1, suppressFirst: false },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        pages,
      });

      store.getState().runPreflight();
    });

    // 2. Footer displays error
    const footerBtn = page.locator('[data-testid="footer-preflight-status"]');
    await expect(footerBtn).toBeVisible();
    await expect(footerBtn).toContainText('galat');

    // 3. Click footer status to open preflight card in Inspector
    await footerBtn.click();
    const preflightCard = page.locator('[data-testid="inspector-preflight-card"]');
    await expect(preflightCard).toBeVisible();

    // 4. Click fix button to remediate placeholder text
    const fixBtn = page.locator('[data-testid^="btn-fix-placeholder_text"]');
    await expect(fixBtn).toBeVisible();
    await fixBtn.click();

    // 5. Status transitions to "Siap cetak"
    await expect(footerBtn).toContainText('Siap cetak');

    // 6. Modify a page (update position of an element)
    await page.evaluate(() => {
      const store = (window as unknown as { __DOCUMENT_STORE__: E2EStore }).__DOCUMENT_STORE__;
      store.getState().updateElement('p-2', 'text-2', { x: 38 });
    });

    // 7. Status immediately switches back to "Perlu diperiksa ulang"
    await expect(footerBtn).toContainText('Perlu diperiksa ulang');

    // 8. Run axe accessibility check
    const accessibilityScanResults = await new AxeBuilder({ page })
      .disableRules(['color-contrast'])
      .analyze();

    const severeViolations = accessibilityScanResults.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical'
    );
    expect(severeViolations).toEqual([]);

    // Baseline screenshot
    const screenshot = await page.screenshot();
    await testInfo.attach('preflight-flow-e2e', {
      body: screenshot,
      contentType: 'image/png',
    });
  });
});
