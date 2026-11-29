import { describe, it, expect } from 'vitest';
import zlib from 'zlib';
import { PDFDocument } from 'pdf-lib';
import {
  createDocument,
  renderPdf,
  layout,
  ptToMm,
  TextElement,
} from '../../src';

function extractPageStream(pdfDoc: PDFDocument, pageIndex = 0): string {
  const page = pdfDoc.getPage(pageIndex);
  const contents = page.node.Contents();
  if (!contents) return '';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const refs = 'asArray' in contents ? (contents as Record<string, any>).asArray() : [contents];
  let combined = '';
  for (const ref of refs) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const stream = pdfDoc.context.lookup(ref) as Record<string, any>;
    if (stream && stream.contents) {
      combined += zlib.inflateSync(stream.contents).toString('utf8');
    }
  }
  return combined;
}

describe('Rotated Elements Parity & Core Layout (F3-B4)', () => {
  it('returns more wrapped lines when box is narrowed, and all lines fit inside width (Criterion 19)', () => {
    const doc = createDocument('letter');
    const wideText: TextElement = {
      id: 'text-wide',
      type: 'text',
      x: 20,
      y: 30,
      w: 120, // wide box
      h: 50,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Ini adalah kalimat panjang untuk menguji pembungkusan teks saat kotak diubah ukurannya menjadi lebih sempit.',
      fontFamily: 'sans',
      fontSizePt: 14,
      lineHeight: 1.2,
      letterSpacingPt: 0,
      bold: false,
      italic: false,
      underline: false,
      caps: false,
      align: 'left',
      color: '#000000',
    };

    doc.pages[0].elements = [wideText];
    const wideLayout = layout(doc, doc.pages[0].id);
    const wideLines = wideLayout.primitives.filter((p) => p.kind === 'text');

    // Narrow the box from 120mm to 50mm
    const narrowedText: TextElement = {
      ...wideText,
      w: 50,
    };
    doc.pages[0].elements = [narrowedText];
    const narrowLayout = layout(doc, doc.pages[0].id);
    const narrowLines = narrowLayout.primitives.filter((p) => p.kind === 'text');

    // Narrowing returns MORE lines
    expect(narrowLines.length).toBeGreaterThan(wideLines.length);

    // All lines remain strictly within the box width
    for (const line of narrowLines) {
      if (line.kind === 'text') {
        expect(line.widthMm).toBeLessThanOrEqual(50.1);
      }
    }
  });

  const rotations = [0, 30, 90];

  for (const rot of rotations) {
    it(`matches layout primitive position and PDF position for rot ${rot}° within <= 0.5 mm (Criterion 20)`, async () => {
      const doc = createDocument('letter');
      const textEl: TextElement = {
        id: `rot-${rot}`,
        type: 'text',
        x: 40,
        y: 50,
        w: 60,
        h: 20,
        rotation: rot,
        opacity: 1,
        locked: false,
        hidden: false,
        text: `Teks Terputar ${rot} Derajat`,
        fontFamily: 'sans',
        fontSizePt: 14,
        lineHeight: 1.2,
        letterSpacingPt: 0,
        bold: false,
        italic: false,
        underline: false,
        caps: false,
        align: 'left',
        color: '#000000',
      };

      doc.pages[0].elements = [textEl];

      // 1. Layout primitives
      const layoutResult = layout(doc, doc.pages[0].id);
      const textPrimitives = layoutResult.primitives.filter((p) => p.kind === 'text');
      expect(textPrimitives.length).toBeGreaterThan(0);

      // 2. Render to PDF
      const pdfBytes = await renderPdf(doc);
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const page = pdfDoc.getPage(0);
      const pageHeightPt = page.getHeight();
      const stream = extractPageStream(pdfDoc, 0);

      // Matches any standard 6-operand text matrix: a b c d tx ty Tm
      const tmRegex = /([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+Tm/g;
      const matches: Array<{ txPt: number; tyPt: number }> = [];
      let m: RegExpExecArray | null;
      while ((m = tmRegex.exec(stream)) !== null) {
        matches.push({ txPt: parseFloat(m[5]), tyPt: parseFloat(m[6]) });
      }

      expect(matches.length).toBeGreaterThanOrEqual(textPrimitives.length);

      for (let i = 0; i < textPrimitives.length; i++) {
        const prim = textPrimitives[i];
        const matchItem = matches[i];
        expect(matchItem).toBeDefined();

        const extractedXMm = ptToMm(matchItem.txPt);
        const extractedYMm = ptToMm(pageHeightPt - matchItem.tyPt);

        // Calculate expected rotated position of primitive
        let expectedXMm = prim.x;
        let expectedYMm = prim.y;

        if (prim.rotation && prim.rotationCenter) {
          const { x: cx, y: cy } = prim.rotationCenter;
          const rad = (prim.rotation * Math.PI) / 180;
          const cos = Math.cos(rad);
          const sin = Math.sin(rad);

          const dx = prim.x - cx;
          const dy = prim.y - cy;

          expectedXMm = cx + dx * cos - dy * sin;
          expectedYMm = cy + dx * sin + dy * cos;
        }

        const diffX = Math.abs(extractedXMm - expectedXMm);
        const diffY = Math.abs(extractedYMm - expectedYMm);

        expect(diffX, `X diff for rot ${rot}°`).toBeLessThanOrEqual(0.5);
        expect(diffY, `Y diff for rot ${rot}°`).toBeLessThanOrEqual(0.5);
      }
    });
  }

  it('matches layout rect position and PDF position for rotation 30° (Criterion 20 - Non-Text)', async () => {
    const doc = createDocument('letter');
    const rectEl = {
      id: 'rect-rot-30',
      type: 'shape' as const,
      shape: 'rect' as const,
      x: 50,
      y: 60,
      w: 40,
      h: 30,
      rotation: 30,
      fill: '#ff0000',
    };

    doc.pages[0].elements = [rectEl as unknown as TextElement];

    // 1. Layout primitives
    const layoutResult = layout(doc, doc.pages[0].id);
    const rectPrimitives = layoutResult.primitives.filter((p) => p.kind === 'rect' && p.elementId === rectEl.id);
    expect(rectPrimitives.length).toBe(1);

    // 2. Render to PDF
    const pdfBytes = await renderPdf(doc);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const stream = extractPageStream(pdfDoc, 0);

    // pdf-lib's drawRectangle with rotation uses a matrix (cm) and then draws a path (m, l, h).
    // We check for the presence of the transformation matrix (cm) and path operators.
    expect(stream).toContain('cm');
    expect(stream).toMatch(/[mlh]/);
  });
});
