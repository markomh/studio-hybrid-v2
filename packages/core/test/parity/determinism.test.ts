import { describe, it, expect } from 'vitest';
import { generateMaze } from '../../src/puzzles/maze';
import { generateWordSearch } from '../../src/puzzles/wordsearch';
import { generateSudoku } from '../../src/puzzles/sudoku';
import { generateWorksheet } from '../../src/puzzles/worksheet';
import { renderPdf, renderCoverPdf } from '../../src/pdf';
import { createDocument } from '../../src/schema/createDocument';
import { TextElement, ShapeElement } from '../../src/schema';
import { coverGeometry } from '../../src/book/cover';

describe('F4-12 Determinism (G-6)', () => {
  describe('Puzzle Generators Determinism with Same Seed', () => {
    it('generateMaze produces identical maze structure and solutions for identical seeds', () => {
      const seed = 424242;
      const maze1 = generateMaze({ rows: 15, cols: 15, algorithm: 'recursive-backtracker', seed });
      const maze2 = generateMaze({ rows: 15, cols: 15, algorithm: 'recursive-backtracker', seed });
      expect(maze1).toEqual(maze2);
    });

    it('generateWordSearch produces identical grid, word placement, and solutions for identical seeds', () => {
      const seed = 888999;
      const options = {
        size: 12,
        words: ['STUDIO', 'HYBRID', 'PUZZLE', 'CANVAS', 'EXPORT'],
        allowDiagonal: true,
        allowReverse: true,
        seed,
      };
      const ws1 = generateWordSearch(options);
      const ws2 = generateWordSearch(options);
      expect(ws1).toEqual(ws2);
    });

    it('generateSudoku produces identical puzzle and solution boards for identical seeds', () => {
      const seed = 1234567;
      const s1 = generateSudoku({ difficulty: 'medium', seed });
      const s2 = generateSudoku({ difficulty: 'medium', seed });
      expect(s1).toEqual(s2);
    });

    it('generateWorksheet produces identical math problems and answers for identical seeds', () => {
      const seed = 998877;
      const opts = {
        topic: 'addition' as const,
        grade: 3 as const,
        problemCount: 15,
        seed,
      };
      const w1 = generateWorksheet(opts);
      const w2 = generateWorksheet(opts);
      expect(w1).toEqual(w2);
    });
  });

  describe('PDF Export Bit-for-Bit Determinism with Frozen Date', () => {
    it('produces 100% byte-identical PDF output across two exports of the same interior document', async () => {
      const doc = createDocument('letter');
      doc.meta.name = 'Buku Uji Determinisme';

      const text: TextElement = {
        id: 't-1',
        type: 'text',
        x: 25,
        y: 30,
        w: 120,
        h: 20,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        text: 'Judul Dokumen Deterministik',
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

      const shape: ShapeElement = {
        id: 's-1',
        type: 'shape',
        shape: 'rect',
        x: 25,
        y: 60,
        w: 100,
        h: 50,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        fill: '#f1f5f9',
        stroke: '#0f172a',
        strokeWidthMm: 0.5,
        strokeStyle: 'solid',
        flipH: false,
      };

      doc.pages[0].elements = [text, shape];

      const frozenDate = new Date('2025-01-01T12:00:00.000Z');
      const pdfBytes1 = await renderPdf(doc, { freezeDate: frozenDate });
      const pdfBytes2 = await renderPdf(doc, { freezeDate: frozenDate });

      expect(pdfBytes1.byteLength).toBe(pdfBytes2.byteLength);
      expect(pdfBytes1).toEqual(pdfBytes2);
    });

    it('produces 100% byte-identical PDF output across two exports of the same cover document', async () => {
      const doc = createDocument('6x9');
      doc.pages = Array.from({ length: 24 }).map((_, i) => ({
        id: `p-${i + 1}`,
        role: 'body',
        elements: [],
      }));

      const geom = coverGeometry(doc.meta, 24);
      doc.cover = {
        page: {
          id: 'cover-page',
          role: 'cover',
          elements: [
            {
              id: 'cover-title',
              type: 'text',
              x: geom.frontX + 15,
              y: 45,
              w: 70,
              h: 15,
              rotation: 0,
              opacity: 1,
              locked: false,
              hidden: false,
              text: 'Cover Deterministik',
              fontFamily: 'sans',
              fontSizePt: 18,
              lineHeight: 1.2,
              letterSpacingPt: 0,
              bold: true,
              italic: false,
              underline: false,
              caps: false,
              align: 'center',
              color: '#000000',
            },
          ],
        },
        spineMm: geom.spineWidthMm,
      };

      const frozenDate = new Date('2025-01-01T12:00:00.000Z');
      const coverBytes1 = await renderCoverPdf(doc, { freezeDate: frozenDate });
      const coverBytes2 = await renderCoverPdf(doc, { freezeDate: frozenDate });

      expect(coverBytes1.byteLength).toBe(coverBytes2.byteLength);
      expect(coverBytes1).toEqual(coverBytes2);
    });
  });
});
