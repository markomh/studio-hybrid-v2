import { describe, it, expect } from 'vitest';
import { createDocument, layout, hitTest, computeMargins } from '../src';

describe('F4-2 pagenumber layout rules', () => {
  it('places page number on outer corner: right on recto, left on verso within margins and offsetMm', () => {
    const doc = createDocument('6x9');
    doc.pages = [
      { id: 'page-1', role: 'body', elements: [] }, // Recto (Page 1)
      { id: 'page-2', role: 'body', elements: [] }, // Verso (Page 2)
    ];

    const offsetMm = doc.meta.pageNumbers?.offsetMm ?? 8;
    const heightMm = doc.meta.trim.heightMm;
    const widthMm = doc.meta.trim.widthMm;

    // 1. Recto page layout
    const layout1 = layout(doc, 'page-1');
    const p1Margins = computeMargins(doc, 0);
    const p1Num = layout1.primitives.find((p) => p.source === 'page-number');
    expect(p1Num).toBeDefined();
    expect(p1Num?.kind).toBe('text');

    if (p1Num?.kind === 'text') {
      expect(p1Num.text).toBe('1');
      expect(p1Num.align).toBe('right');
      // Positioned offsetMm from bottom trim edge (±0.01 mm)
      expect(Math.abs((heightMm - p1Num.y) - offsetMm)).toBeLessThanOrEqual(0.01);
      // Within margins: right edge of text reaches right margin
      expect(p1Num.x + p1Num.widthMm).toBeCloseTo(widthMm - p1Margins.rightMm, 2);
      expect(p1Num.x).toBeGreaterThanOrEqual(p1Margins.leftMm);
    }

    // 2. Verso page layout
    const layout2 = layout(doc, 'page-2');
    const p2Margins = computeMargins(doc, 1);
    const p2Num = layout2.primitives.find((p) => p.source === 'page-number');
    expect(p2Num).toBeDefined();
    expect(p2Num?.kind).toBe('text');

    if (p2Num?.kind === 'text') {
      expect(p2Num.text).toBe('2');
      expect(p2Num.align).toBe('left');
      // Positioned offsetMm from bottom trim edge (±0.01 mm)
      expect(Math.abs((heightMm - p2Num.y) - offsetMm)).toBeLessThanOrEqual(0.01);
      // Within margins: left edge starts at left margin
      expect(p2Num.x).toBeCloseTo(p2Margins.leftMm, 2);
      expect(p2Num.x + p2Num.widthMm).toBeLessThanOrEqual(widthMm - p2Margins.rightMm);
    }
  });

  it('renders Roman numerals for front matter pages', () => {
    const doc = createDocument('6x9');
    doc.pages = [
      { id: 'fm-1', role: 'front_matter', elements: [] },
      { id: 'fm-2', role: 'front_matter', elements: [] },
    ];

    const layoutFm1 = layout(doc, 'fm-1');
    const fm1Num = layoutFm1.primitives.find((p) => p.source === 'page-number');
    expect(fm1Num).toBeDefined();
    if (fm1Num?.kind === 'text') {
      expect(fm1Num.text).toBe('i');
    }

    const layoutFm2 = layout(doc, 'fm-2');
    const fm2Num = layoutFm2.primitives.find((p) => p.source === 'page-number');
    expect(fm2Num).toBeDefined();
    if (fm2Num?.kind === 'text') {
      expect(fm2Num.text).toBe('ii');
    }
  });

  it('does not produce page number primitive when style is none or for cover', () => {
    const doc = createDocument('6x9');
    doc.pages = [
      { id: 'cov-1', role: 'cover', elements: [] },
      {
        id: 'body-none',
        role: 'body',
        elements: [],
        numbering: { style: 'none' },
      },
    ];

    const layoutCover = layout(doc, 'cov-1');
    expect(layoutCover.primitives.find((p) => p.source === 'page-number')).toBeUndefined();

    const layoutNone = layout(doc, 'body-none');
    expect(layoutNone.primitives.find((p) => p.source === 'page-number')).toBeUndefined();
  });

  it('dynamically updates labels when pages are added or removed without touching elements', () => {
    const doc = createDocument('6x9');
    doc.pages = [
      { id: 'p1', role: 'body', elements: [] },
      { id: 'p2', role: 'body', elements: [] },
    ];

    let l2 = layout(doc, 'p2');
    let p2Num = l2.primitives.find((p) => p.source === 'page-number');
    if (p2Num?.kind === 'text') {
      expect(p2Num.text).toBe('2');
    }

    // Insert new page before p2
    doc.pages.splice(1, 0, { id: 'p-new', role: 'body', elements: [] });

    // Now p2 is at index 2 (page 3)
    l2 = layout(doc, 'p2');
    p2Num = l2.primitives.find((p) => p.source === 'page-number');
    if (p2Num?.kind === 'text') {
      expect(p2Num.text).toBe('3');
      expect(p2Num.align).toBe('right'); // now index 2 is recto!
    }

    // Remove first page
    doc.pages.splice(0, 1);

    // Now p2 is at index 1 (page 2)
    l2 = layout(doc, 'p2');
    p2Num = l2.primitives.find((p) => p.source === 'page-number');
    if (p2Num?.kind === 'text') {
      expect(p2Num.text).toBe('2');
      expect(p2Num.align).toBe('left'); // now index 1 is verso!
    }
  });

  it('never stores page number in document elements and hit test does not hit it', () => {
    const doc = createDocument('6x9');
    doc.pages = [{ id: 'p1', role: 'body', elements: [] }];

    const docBefore = JSON.parse(JSON.stringify(doc));
    const layoutRes = layout(doc, 'p1');

    // Document elements remain completely untouched
    expect(doc).toEqual(docBefore);
    expect(doc.pages[0].elements.length).toBe(0);

    const pageNumPrim = layoutRes.primitives.find((p) => p.source === 'page-number');
    expect(pageNumPrim).toBeDefined();

    if (pageNumPrim?.kind === 'text') {
      // Hit testing at page number position returns undefined (not hit)
      const hit = hitTest(doc.pages[0], { x: pageNumPrim.x + 1, y: pageNumPrim.y });
      expect(hit).toBeUndefined();
    }
  });
});
