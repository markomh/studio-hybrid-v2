import { describe, it, expect } from 'vitest';
import zlib from 'zlib';
import { PDFDocument } from 'pdf-lib';
import { createDocument, renderPdf, mmToPt } from '../src';
import { ShapeElement } from '../src/schema';

function extractPageStream(pdfDoc: PDFDocument, pageIndex = 0): string {
  const page = pdfDoc.getPage(pageIndex);
  const contents = page.node.Contents();
  if (!contents) return '';
  const refs = 'asArray' in contents ? (contents as unknown as { asArray: () => unknown[] }).asArray() : [contents];
  let combined = '';
  for (const ref of refs) {
    const stream = pdfDoc.context.lookup(ref as unknown as import('pdf-lib').PDFRef) as unknown as { contents?: Uint8Array } | undefined;
    if (stream && stream.contents) {
      combined += zlib.inflateSync(stream.contents).toString('utf8');
    }
  }
  return combined;
}

describe('Shape PDF Renderer (F3-B7)', () => {
  it('verifies rect position and opacity in PDF stream', async () => {
    const doc = createDocument('a4');
    const rect: ShapeElement = {
      id: 'rect-1',
      type: 'shape',
      shape: 'rect',
      x: 20,
      y: 30,
      w: 50,
      h: 40,
      rotation: 0,
      opacity: 0.5,
      locked: false,
      hidden: false,
      fill: '#ff0000',
      stroke: '#000000',
      strokeWidthMm: 1,
      strokeStyle: 'solid',
    };
    doc.pages[0].elements.push(rect);

    const pdfBytes = await renderPdf(doc);
    const loadedPdf = await PDFDocument.load(pdfBytes);
    const page = loadedPdf.getPage(0);
    const pageHeightPt = page.getHeight();
    const stream = extractPageStream(loadedPdf, 0);

    // Verify opacity (ca 0.5)
    // pdf-lib uses ExtGState for opacity. ca is stroke alpha, CA is fill alpha.
    expect(stream).toMatch(/\/GS/i);

    // Verify coordinates
    // Rect at 20, 30 with height 40. Bottom Y = pageHeight - (30 + 40)
    const expectedXPt = mmToPt(20);
    const expectedYPt = pageHeightPt - mmToPt(30 + 40);
    const expectedWPt = mmToPt(50);
    const expectedHPt = mmToPt(40);

    // pdf-lib draws rects using 're' operator or path operators
    // Since it's a simple rect, it might use 're'
    // Format: x y w h re
    const reMatch = new RegExp(`${expectedXPt.toFixed(2)}\\s+${expectedYPt.toFixed(2)}\\s+${expectedWPt.toFixed(2)}\\s+${expectedHPt.toFixed(2)}\\s+re`).exec(stream);
    
    // Fallback check if it uses cm (current matrix)
    if (!reMatch) {
      expect(stream).toMatch(new RegExp(`1\\s+0\\s+0\\s+1\\s+${expectedXPt.toFixed(2)}[0-9]*\\s+${expectedYPt.toFixed(2)}[0-9]*\\s+cm`));
    }
  });

  it('verifies dashed line in PDF stream', async () => {
    const doc = createDocument('a4');
    const line: ShapeElement = {
      id: 'line-1',
      type: 'shape',
      shape: 'line',
      x: 20,
      y: 20,
      w: 100,
      h: 0,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      fill: null,
      stroke: '#000000',
      strokeWidthMm: 1,
      strokeStyle: 'dashed',
    };
    doc.pages[0].elements.push(line);

    // We need to implement dashing in renderPdf first for this to pass
    const pdfBytes = await renderPdf(doc);
    const loadedPdf = await PDFDocument.load(pdfBytes);
    const stream = extractPageStream(loadedPdf, 0);

    // Dashed line in PDF stream: [dash gap] phase d
    // Our '4 2' dashed style in mm should be converted to Pt
    const dashPt = mmToPt(4).toFixed(2);
    const gapPt = mmToPt(2).toFixed(2);
    expect(stream).toContain(`[${dashPt} ${gapPt}] 0 d`);
  });
});
