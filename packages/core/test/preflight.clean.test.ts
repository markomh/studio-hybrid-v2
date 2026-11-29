import { describe, it, expect } from 'vitest';
import { createDocument, preflight, TextElement } from '../src';

function createValidCleanDocument() {
  const doc = createDocument('6x9');
  doc.meta.bleedMm = 3.175;

  // Satisfy KDP minPages (24 pages)
  doc.pages = [];
  // 1 Cover page with safe non-placeholder element
  doc.pages.push({
    id: 'cov-1',
    role: 'cover',
    elements: [
      {
        id: 'cov-title',
        type: 'text',
        x: 30,
        y: 30,
        w: 90,
        h: 20,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        text: 'Judul Resmi Buku Aktivitas',
        fontFamily: 'sans',
        fontSizePt: 20,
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
  });

  // 23 Body pages with valid customized text inside safe margins
  for (let i = 1; i <= 23; i++) {
    const textEl: TextElement = {
      id: `text-${i}`,
      type: 'text',
      x: 30,
      y: 30,
      w: 90,
      h: 20,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: `Konten Halaman Cetak ${i}`,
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

    doc.pages.push({
      id: `p-${i}`,
      role: 'body',
      elements: [textEl],
    });
  }

  return doc;
}

describe('F4-3 preflight clean document validation', () => {
  it('clean document fixture produces empty issues and zero error/warning summary', () => {
    const cleanDoc = createValidCleanDocument();
    expect(cleanDoc.pages.length).toBe(24);

    const result = preflight(cleanDoc, { target: 'kdp-interior' });

    expect(result.issues).toEqual([]);
    expect(result.summary.errors).toBe(0);
    expect(result.summary.warnings).toBe(0);
    expect(result.summary.infos).toBe(0);
    expect(result.docHash).toBeDefined();
    expect(result.checkedAt).toBeDefined();
  });
});
