import { describe, it, expect } from 'vitest';
import { hashDocument } from '../src/book/hash';
import { createDocument, preflight } from '../src';

describe('F4-3 preflight hash calculation', () => {
  it('produces identical hash for identical documents regardless of object key insertion order', () => {
    const doc1 = createDocument('6x9');
    doc1.meta.name = 'Buku A';

    // Construct doc2 with scrambled key orders
    const doc2 = {
      pages: doc1.pages.map((p) => ({
        elements: [...p.elements],
        role: p.role,
        id: p.id,
      })),
      schemaVersion: 2 as const,
      meta: {
        updatedAt: doc1.meta.updatedAt,
        createdAt: doc1.meta.createdAt,
        margins: {
          outsideMm: doc1.meta.margins.outsideMm,
          insideMm: doc1.meta.margins.insideMm,
          bottomMm: doc1.meta.margins.bottomMm,
          topMm: doc1.meta.margins.topMm,
        },
        colorMode: doc1.meta.colorMode,
        paper: doc1.meta.paper,
        bleedMm: doc1.meta.bleedMm,
        trim: {
          heightMm: doc1.meta.trim.heightMm,
          widthMm: doc1.meta.trim.widthMm,
          preset: doc1.meta.trim.preset,
        },
        name: 'Buku A',
        pageNumbers: doc1.meta.pageNumbers,
      },
      id: doc1.id,
    };

    const hash1 = hashDocument(doc1);
    const hash2 = hashDocument(doc2);

    expect(hash1).toBe(hash2);
    expect(hash1.length).toBe(64); // 64 hex characters (256-bit SHA-256)
  });

  it('changes hash when single element is moved by 0.01 mm', () => {
    const doc1 = createDocument('6x9');
    doc1.pages[0].elements = [
      {
        id: 'txt-1',
        type: 'text',
        x: 20,
        y: 20,
        w: 50,
        h: 20,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        text: 'Hello World',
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
      },
    ];

    const doc2 = JSON.parse(JSON.stringify(doc1));
    doc2.pages[0].elements[0].x = 20.01;

    const hash1 = hashDocument(doc1);
    const hash2 = hashDocument(doc2);

    expect(hash1).not.toBe(hash2);
  });

  it('preflight docHash result matches direct hashDocument(doc)', () => {
    const doc = createDocument('6x9');
    const result = preflight(doc);

    expect(result.docHash).toBe(hashDocument(doc));
  });
});
