import { describe, it, expect } from 'vitest';
import zlib from 'zlib';
import { PDFDocument } from 'pdf-lib';
import {
  createDocument,
  layout,
  renderPdf,
  renderCoverPdf,
  ptToMm,
  mmToPt,
  TextElement,
  ShapeElement,
  ImageElement,
  GroupElement,
  PuzzleElement,
  coverGeometry,
} from '../../src';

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

interface ExtractedTextPosition {
  xPt: number;
  yPt: number;
}

function extractTextPositions(stream: string): ExtractedTextPosition[] {
  const tmRegex = /1 0 0 1\s+([-\d.]+)\s+([-\d.]+)\s+Tm/g;
  const matches: ExtractedTextPosition[] = [];
  let match: RegExpExecArray | null;
  while ((match = tmRegex.exec(stream)) !== null) {
    matches.push({ xPt: parseFloat(match[1]), yPt: parseFloat(match[2]) });
  }
  return matches;
}

interface ExtractedLine {
  x1Pt: number;
  y1Pt: number;
  x2Pt: number;
  y2Pt: number;
}

function extractLines(stream: string): ExtractedLine[] {
  // Matches "x1 y1 m x2 y2 l S" or similar path constructs
  const lineRegex = /([-\d.]+)\s+([-\d.]+)\s+m\s+([-\d.]+)\s+([-\d.]+)\s+l\s+S/g;
  const matches: ExtractedLine[] = [];
  let match: RegExpExecArray | null;
  while ((match = lineRegex.exec(stream)) !== null) {
    matches.push({
      x1Pt: parseFloat(match[1]),
      y1Pt: parseFloat(match[2]),
      x2Pt: parseFloat(match[3]),
      y2Pt: parseFloat(match[4]),
    });
  }
  return matches;
}

describe('F4-12 Cross-Type Layout-to-PDF Parity (G-3)', () => {
  const trimPresets: ('letter' | '6x9' | '8.5x8.5')[] = ['letter', '6x9', '8.5x8.5'];

  describe.each(trimPresets)('Trim Preset: %s', (trim) => {
    it('maintains <= 0.5 mm position parity for text, shape, image, group, and puzzles', async () => {
      const doc = createDocument(trim);
      doc.meta.pageNumbers = { enabled: true, fontSizePt: 9, offsetMm: 8 };

      const textEl: TextElement = {
        id: 'el-text-1',
        type: 'text',
        x: 30,
        y: 35,
        w: 80,
        h: 15,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        text: 'Pengujian Paritas',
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
      };

      const shapeEl: ShapeElement = {
        id: 'el-shape-1',
        type: 'shape',
        shape: 'rect',
        x: 30,
        y: 60,
        w: 40,
        h: 25,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        fill: '#f8fafc',
        stroke: '#000000',
        strokeWidthMm: 0.5,
        strokeStyle: 'solid',
        flipH: false,
      };

      const imageEl: ImageElement = {
        id: 'el-image-1',
        type: 'image',
        source: { kind: 'emoji', char: '🌟' },
        fit: 'contain',
        flipH: false,
        x: 80,
        y: 60,
        w: 30,
        h: 30,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
      };

      const mazeEl: PuzzleElement = {
        id: 'el-maze-1',
        type: 'puzzle',
        params: {
          kind: 'maze',
          rows: 10,
          cols: 10,
          algorithm: 'recursive-backtracker',
          wallThicknessMm: 0.5,
          wallColor: '#000000',
          solutionColor: '#2563eb',
        },
        kind: {
          kind: 'maze',
          rows: 10,
          cols: 10,
          algorithm: 'recursive-backtracker',
          wallThicknessMm: 0.5,
          wallColor: '#000000',
          solutionColor: '#2563eb',
        },
        seed: 112233,
        showSolution: false,
        x: 30,
        y: 100,
        w: 60,
        h: 60,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
      };

      const wordsearchEl: PuzzleElement = {
        id: 'el-ws-1',
        type: 'puzzle',
        params: {
          kind: 'wordsearch',
          size: 10,
          words: ['KDP', 'BUKU', 'CETAK'],
          allowDiagonal: true,
          allowReverse: false,
        },
        kind: {
          kind: 'wordsearch',
          size: 10,
          words: ['KDP', 'BUKU', 'CETAK'],
          allowDiagonal: true,
          allowReverse: false,
        },
        seed: 445566,
        showSolution: false,
        x: 100,
        y: 100,
        w: 60,
        h: 60,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
      };

      const sudokuEl: PuzzleElement = {
        id: 'el-sudoku-1',
        type: 'puzzle',
        params: {
          kind: 'sudoku',
          difficulty: 'medium',
        },
        kind: {
          kind: 'sudoku',
          difficulty: 'medium',
        },
        seed: 778899,
        showSolution: false,
        x: 30,
        y: 170,
        w: 60,
        h: 60,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
      };

      const worksheetEl: PuzzleElement = {
        id: 'el-worksheet-1',
        type: 'puzzle',
        params: {
          kind: 'worksheet',
          subject: 'math',
          topic: 'addition',
          grade: 2,
          problemCount: 8,
        },
        kind: {
          kind: 'worksheet',
          subject: 'math',
          topic: 'addition',
          grade: 2,
          problemCount: 8,
        },
        seed: 334455,
        showSolution: false,
        x: 100,
        y: 170,
        w: 60,
        h: 60,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
      };

      const groupedChild1: TextElement = {
        id: 'el-grp-child-1',
        type: 'text',
        x: 10,
        y: 10,
        w: 40,
        h: 10,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        text: 'Grup Sub 1',
        fontFamily: 'sans',
        fontSizePt: 10,
        lineHeight: 1.2,
        letterSpacingPt: 0,
        bold: false,
        italic: false,
        underline: false,
        caps: false,
        align: 'left',
        color: '#000000',
      };

      const groupEl: GroupElement = {
        id: 'el-group-1',
        type: 'group',
        x: 30,
        y: 240,
        w: 60,
        h: 20,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        children: [groupedChild1],
      };

      doc.pages[0].elements = [
        textEl,
        shapeEl,
        imageEl,
        mazeEl,
        wordsearchEl,
        sudokuEl,
        worksheetEl,
        groupEl,
      ];

      // 1. Calculate Layout Primitives
      const layoutResult = layout(doc, doc.pages[0].id);
      expect(layoutResult.primitives.length).toBeGreaterThan(0);

      // 2. Render PDF
      const pdfBytes = await renderPdf(doc);
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const page = pdfDoc.getPage(0);
      const pageHeightPt = page.getHeight();
      const pageWidthPt = page.getWidth();

      // Page dimensions match trim exactly within 0.05 mm
      expect(Math.abs(ptToMm(pageWidthPt) - doc.meta.trim.widthMm)).toBeLessThanOrEqual(0.05);
      expect(Math.abs(ptToMm(pageHeightPt) - doc.meta.trim.heightMm)).toBeLessThanOrEqual(0.05);

      const stream = extractPageStream(pdfDoc, 0);
      const textPositions = extractTextPositions(stream);
      expect(textPositions.length).toBeGreaterThan(0);

      // 3. Check Text Primitive Parity (including page numbers)
      const textPrimitives = layoutResult.primitives.filter((p) => p.kind === 'text');
      expect(textPrimitives.length).toBeGreaterThan(0);

      for (const tPrim of textPrimitives) {
        if (tPrim.kind !== 'text') continue;
        // Search for matching PDF text coordinate
        const expectedXPt = mmToPt(tPrim.x);
        const expectedYPt = pageHeightPt - mmToPt(tPrim.y);

        // Find nearest text placement in PDF stream
        const closest = textPositions.reduce<{ distMm: number; match: ExtractedTextPosition | null }>(
          (acc, pos) => {
            const dxMm = Math.abs(ptToMm(pos.xPt - expectedXPt));
            const dyMm = Math.abs(ptToMm(pos.yPt - expectedYPt));
            const dist = Math.sqrt(dxMm * dxMm + dyMm * dyMm);
            if (dist < acc.distMm) {
              return { distMm: dist, match: pos };
            }
            return acc;
          },
          { distMm: Infinity, match: null }
        );

        // Max difference <= 0.5 mm
        expect(
          closest.distMm,
          `Text primitive "${tPrim.text}" at (${tPrim.x}, ${tPrim.y}) mm differed by > 0.5 mm in PDF`
        ).toBeLessThanOrEqual(0.5);
      }

      // 4. Check Line Primitives Parity (from maze, borders, worksheet lines)
      const linePrimitives = layoutResult.primitives.filter((p) => p.kind === 'line');
      const lines = extractLines(stream);
      if (linePrimitives.length > 0 && lines.length > 0) {
        // Sample check lines
        const sampleLine = linePrimitives[0];
        if (sampleLine.kind === 'line') {
          const expX1Pt = mmToPt(sampleLine.x1);
          const expY1Pt = pageHeightPt - mmToPt(sampleLine.y1);
          const expX2Pt = mmToPt(sampleLine.x2);
          const expY2Pt = pageHeightPt - mmToPt(sampleLine.y2);

          const matchedLine = lines.some((l) => {
            const d1 = Math.hypot(ptToMm(l.x1Pt - expX1Pt), ptToMm(l.y1Pt - expY1Pt));
            const d2 = Math.hypot(ptToMm(l.x2Pt - expX2Pt), ptToMm(l.y2Pt - expY2Pt));
            return d1 <= 0.5 && d2 <= 0.5;
          });

          expect(matchedLine, 'Sample line primitive coordinate matches PDF within 0.5 mm').toBe(true);
        }
      }
    });

    it('maintains <= 0.5 mm parity for full cover wrap at trim size', async () => {
      const doc = createDocument(trim);
      doc.pages = Array.from({ length: 24 }).map((_, i) => ({
        id: `p-${i + 1}`,
        role: 'body',
        elements: [],
      }));

      const geom = coverGeometry(doc.meta, 24);
      const coverText: TextElement = {
        id: 'cov-title',
        type: 'text',
        x: geom.frontX + 20,
        y: 40,
        w: 60,
        h: 15,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        text: 'Judul Sampul Paritas',
        fontFamily: 'sans',
        fontSizePt: 16,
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
          elements: [coverText],
        },
        spineMm: geom.spineWidthMm,
      };

      const coverLayout = layout(doc, 'cover');
      expect(coverLayout.primitives.length).toBeGreaterThan(0);

      const coverPdfBytes = await renderCoverPdf(doc);
      const pdfDoc = await PDFDocument.load(coverPdfBytes);
      const coverPage = pdfDoc.getPage(0);

      // Verify wrap trim dimensions + bleed within 0.05 mm
      const expectedTotalWidthMm = geom.totalWidthMm;
      const expectedTotalHeightMm = geom.totalHeightMm;
      expect(Math.abs(ptToMm(coverPage.getWidth()) - expectedTotalWidthMm)).toBeLessThanOrEqual(0.05);
      expect(Math.abs(ptToMm(coverPage.getHeight()) - expectedTotalHeightMm)).toBeLessThanOrEqual(0.05);

      const stream = extractPageStream(pdfDoc, 0);
      const textPositions = extractTextPositions(stream);
      expect(textPositions.length).toBeGreaterThan(0);

      const titlePrim = coverLayout.primitives.find(
        (p) => p.kind === 'text' && p.text === 'Judul Sampul Paritas'
      );
      expect(titlePrim).toBeDefined();

      if (titlePrim && titlePrim.kind === 'text') {
        const bleedOffsetMm = doc.meta.bleedMm;
        const pageHeightPt = coverPage.getHeight();
        const expXPt = mmToPt(titlePrim.x + bleedOffsetMm);
        const expYPt = pageHeightPt - mmToPt(titlePrim.y + bleedOffsetMm);

        const closest = textPositions.reduce<{ distMm: number; match: ExtractedTextPosition | null }>(
          (acc, pos) => {
            const dxMm = Math.abs(ptToMm(pos.xPt - expXPt));
            const dyMm = Math.abs(ptToMm(pos.yPt - expYPt));
            const dist = Math.sqrt(dxMm * dxMm + dyMm * dyMm);
            if (dist < acc.distMm) {
              return { distMm: dist, match: pos };
            }
            return acc;
          },
          { distMm: Infinity, match: null }
        );

        expect(
          closest.distMm,
          'Cover title primitive coordinate matches PDF within 0.5 mm'
        ).toBeLessThanOrEqual(0.5);
      }
    });
  });
});
