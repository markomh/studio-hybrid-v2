import { describe, it, expect } from 'vitest';
import zlib from 'zlib';
import { PDFDocument } from 'pdf-lib';
import { createDocument, renderPdf, ptToMm, computeMargins } from '../src';
import { layoutBorder, RectPrimitive } from '../src/layout/border';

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

interface ParsedPdfRect {
  xPt: number;
  yPt: number;
  widthPt: number;
  heightPt: number;
}

/**
 * Extracts rectangles drawn with black stroke (0 0 0 RG), which correspond to page border paths.
 * pdf-lib draws rectangles via:
 * q
 * 0 0 0 RG
 * ... w
 * 1 0 0 1 <tx> <ty> cm
 * ...
 * 0 0 m
 * 0 <height> l
 * <width> <height> l
 * <width> 0 l
 * h
 * S
 * Q
 */
function extractBorderRectangles(stream: string): ParsedPdfRect[] {
  const rects: ParsedPdfRect[] = [];
  const qBlocks = stream.split(/(?=q\n)/);

  for (const block of qBlocks) {
    // Only examine blocks that stroke with black border color (0 0 0 RG)
    if (!block.includes('0 0 0 RG')) continue;

    const cmMatch = /1 0 0 1 (-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+cm/.exec(block);
    const pathMatch = /0 0 m\s+0 (-?\d+(?:\.\d+)?)\s+l\s+(-?\d+(?:\.\d+)?)/.exec(block);

    if (cmMatch && pathMatch) {
      rects.push({
        xPt: parseFloat(cmMatch[1]),
        yPt: parseFloat(cmMatch[2]),
        heightPt: parseFloat(pathMatch[1]),
        widthPt: parseFloat(pathMatch[2]),
      });
    }
  }

  return rects;
}

describe('Border PDF Renderer (F3-B6, I-1, I-6, acceptance criteria)', () => {
  const styles: Array<'simple' | 'double' | 'rounded' | 'dots'> = [
    'simple',
    'double',
    'rounded',
    'dots',
  ];

  for (const style of styles) {
    it(`renders border style "${style}" in PDF with positions matching layout primitives within <= 0.05 mm`, async () => {
      const doc = createDocument('letter');
      doc.pages[0].border = style;

      // 1. Get border primitives from core layoutBorder
      const margins = computeMargins(doc, 0);
      const borderPrimitives = layoutBorder(
        style,
        doc.meta.trim.widthMm,
        doc.meta.trim.heightMm,
        margins
      ) as RectPrimitive[];
      expect(borderPrimitives.length).toBeGreaterThan(0);

      // 2. Render to PDF
      const pdfBytes = await renderPdf(doc);
      const loadedPdf = await PDFDocument.load(pdfBytes);
      const pageHeightPt = loadedPdf.getPage(0).getHeight();
      const stream = extractPageStream(loadedPdf, 0);

      // 3. Extract rectangles from PDF operator stream
      const pageBorderRects = extractBorderRectangles(stream);
      expect(pageBorderRects.length).toBe(borderPrimitives.length);

      for (let i = 0; i < borderPrimitives.length; i++) {
        const prim = borderPrimitives[i];
        const pdfRect = pageBorderRects[i];

        // Convert PDF bottom-left pt coords back to top-down mm
        const xMm = ptToMm(pdfRect.xPt);
        const widthMm = ptToMm(pdfRect.widthPt);
        const heightMm = ptToMm(pdfRect.heightPt);
        const yMm = ptToMm(pageHeightPt - pdfRect.yPt - pdfRect.heightPt);

        // Verification requirement: posisi bentuk bingkai di PDF berbeda <= 0.05 mm dari primitif layout
        expect(Math.abs(xMm - prim.x)).toBeLessThanOrEqual(0.05);
        expect(Math.abs(yMm - prim.y)).toBeLessThanOrEqual(0.05);
        expect(Math.abs(widthMm - prim.width)).toBeLessThanOrEqual(0.05);
        expect(Math.abs(heightMm - prim.height)).toBeLessThanOrEqual(0.05);
      }
    });
  }
});
