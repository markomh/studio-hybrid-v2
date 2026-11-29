import { describe, it, expect } from 'vitest';
import { createDocument, preflight, TextElement, ShapeElement } from '../src';

describe('F4-3 preflight performance benchmarking', () => {
  it('completes preflight check for a 100-page document with 20 elements per page in < 500 ms', () => {
    const doc = createDocument('6x9');
    doc.meta.bleedMm = 3.175;
    doc.pages = [];

    // Construct 100 pages with 20 elements per page (2000 total elements)
    for (let p = 1; p <= 100; p++) {
      const elements: (TextElement | ShapeElement)[] = [];

      for (let e = 1; e <= 10; e++) {
        elements.push({
          id: `text-p${p}-e${e}`,
          type: 'text',
          x: 25,
          y: 20 + e * 12,
          w: 80,
          h: 8,
          rotation: 0,
          opacity: 1,
          locked: false,
          hidden: false,
          text: `Halaman ${p} Baris ${e} Contoh Konten`,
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
        });
      }

      for (let s = 1; s <= 10; s++) {
        elements.push({
          id: `shape-p${p}-s${s}`,
          type: 'shape',
          shape: 'rect',
          x: 110,
          y: 20 + s * 12,
          w: 20,
          h: 8,
          rotation: 0,
          opacity: 1,
          locked: false,
          hidden: false,
          fill: '#f0f0f0',
          stroke: '#cccccc',
          strokeWidthMm: 0.2,
          strokeStyle: 'solid',
          flipH: false,
        });
      }

      doc.pages.push({
        id: `page-${p}`,
        role: p === 1 ? 'cover' : 'body',
        elements,
      });
    }

    expect(doc.pages.length).toBe(100);
    expect(doc.pages.reduce((acc, pg) => acc + pg.elements.length, 0)).toBe(2000);

    // Warm-up run (JIT optimization)
    preflight(doc, { target: 'kdp-interior' });

    // Timed performance run
    const startTime = performance.now();
    const result = preflight(doc, { target: 'kdp-interior' });
    const elapsedMs = performance.now() - startTime;

    expect(result.summary).toBeDefined();
    expect(result.docHash).toBeDefined();
    expect(elapsedMs).toBeLessThan(500);
  });
});
