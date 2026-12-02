import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { createDocument, layout, renderPdf, type ImageElement } from '../src';

describe('F5-1g image missing', () => {
  it('keeps a missing asset as a placeholder and exports a valid PDF', async () => {
    const doc = createDocument('letter');
    const image: ImageElement = {
      id: 'missing-image', type: 'image', x: 20, y: 20, w: 60, h: 40,
      rotation: 0, opacity: 1, locked: false, hidden: false,
      source: { kind: 'asset', assetId: 'does-not-exist' }, fit: 'contain',
    };
    doc.pages[0].elements.push(image);

    expect(() => layout(doc, doc.pages[0].id)).not.toThrow();
    const pdfBytes = await renderPdf(doc);
    const pdf = await PDFDocument.load(pdfBytes);
    expect(pdf.getPageCount()).toBe(1);
  });
});
