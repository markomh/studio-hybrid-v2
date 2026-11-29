import { describe, it, expect } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { createDocument } from '../src/schema/createDocument';
import { coverGeometry } from '../src/book/cover';
import { renderCoverPdf } from '../src/pdf';
import { ptToMm } from '../src/units';
import { TextElement } from '../src/schema';

describe('F4-6 Cover PDF Export', () => {
  it('exports cover PDF with full wrap + bleed dimensions (+-0.05 mm)', async () => {
    const doc = createDocument('6x9');
    doc.pages = Array.from({ length: 100 }).map((_, i) => ({
      id: `p-${i}`,
      role: 'body',
      elements: [],
    }));

    const geom = coverGeometry(doc.meta, 100);
    const expectedWidthMm = geom.totalWidthMm; // wrapTrimWidth + 2 * bleed
    const expectedHeightMm = geom.totalHeightMm; // trimHeight + 2 * bleed

    const testText: TextElement = {
      id: 'cover-title',
      type: 'text',
      x: geom.frontX + 20,
      y: 40,
      w: 80,
      h: 20,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Buku Luar Biasa',
      fontFamily: 'sans',
      fontSizePt: 20,
      lineHeight: 1.2,
      letterSpacingPt: 0,
      bold: true,
      italic: false,
      underline: false,
      caps: false,
      align: 'left',
      color: '#000000',
    };

    doc.cover = {
      page: {
        id: 'cover-page',
        role: 'cover',
        elements: [testText],
      },
      spineMm: geom.spineWidthMm,
    };

    const pdfBytes = await renderCoverPdf(doc);
    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(0);

    const pdfDoc = await PDFDocument.load(pdfBytes);
    expect(pdfDoc.getPageCount()).toBe(1);

    const page = pdfDoc.getPage(0);
    const pdfWidthMm = ptToMm(page.getWidth());
    const pdfHeightMm = ptToMm(page.getHeight());

    expect(Math.abs(pdfWidthMm - expectedWidthMm)).toBeLessThanOrEqual(0.05);
    expect(Math.abs(pdfHeightMm - expectedHeightMm)).toBeLessThanOrEqual(0.05);
  });
});
