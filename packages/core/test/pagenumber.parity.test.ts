import { describe, it, expect } from 'vitest';
import zlib from 'zlib';
import { PDFDocument } from 'pdf-lib';
import { createDocument, layout, renderPdf, ptToMm } from '../src';

function extractPageStream(pdfDoc: PDFDocument, pageIndex = 0): string {
  const page = pdfDoc.getPage(pageIndex);
  const contents = page.node.Contents();
  if (!contents) return '';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const refs = 'asArray' in contents ? (contents as any).asArray() : [contents];
  let combined = '';
  for (const ref of refs) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const stream = pdfDoc.context.lookup(ref) as any;
    if (stream && stream.contents) {
      combined += zlib.inflateSync(stream.contents).toString('utf8');
    }
  }
  return combined;
}

describe('F4-2 pagenumber pdf parity', () => {
  it('matches layout and PDF coordinates within 0.5 mm for page numbers on recto and verso pages', async () => {
    const doc = createDocument('6x9');
    doc.pages = [
      { id: 'p-recto', role: 'body', elements: [] }, // page 1: Recto
      { id: 'p-verso', role: 'body', elements: [] }, // page 2: Verso
    ];

    const pdfBytes = await renderPdf(doc);
    const pdfDoc = await PDFDocument.load(pdfBytes);

    for (let pageIdx = 0; pageIdx < doc.pages.length; pageIdx++) {
      const pageId = doc.pages[pageIdx].id;
      const layoutRes = layout(doc, pageId);
      const pageNumPrim = layoutRes.primitives.find(
        (p) => p.kind === 'text' && p.source === 'page-number'
      );
      expect(pageNumPrim).toBeDefined();

      const page = pdfDoc.getPage(pageIdx);
      const pageHeightPt = page.getHeight();
      const stream = extractPageStream(pdfDoc, pageIdx);

      const tmRegex = /1 0 0 1\s+([-\d.]+)\s+([-\d.]+)\s+Tm/g;
      const matches: Array<{ txPt: number; tyPt: number }> = [];
      let match: RegExpExecArray | null;
      while ((match = tmRegex.exec(stream)) !== null) {
        matches.push({ txPt: parseFloat(match[1]), tyPt: parseFloat(match[2]) });
      }

      expect(matches.length).toBeGreaterThan(0);
      // The last text drawn on page is the page number
      const lastMatch = matches[matches.length - 1];

      const extractedXMm = ptToMm(lastMatch.txPt);
      const extractedYMm = ptToMm(pageHeightPt - lastMatch.tyPt);

      if (pageNumPrim) {
        const diffX = Math.abs(extractedXMm - pageNumPrim.x);
        const diffY = Math.abs(extractedYMm - pageNumPrim.y);

        // Acceptance criterion: diff <= 0.5 mm
        expect(diffX).toBeLessThanOrEqual(0.5);
        expect(diffY).toBeLessThanOrEqual(0.5);
      }
    }
  });
});
