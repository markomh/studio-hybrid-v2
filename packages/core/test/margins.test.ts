import { describe, it, expect } from 'vitest';
import { createDocument } from '../src/schema/createDocument';
import { margins, computeMargins } from '../src/book/margins';
import { gutterMm } from '../src/book/gutter';

describe('F4-1 margins and gutter calculation', () => {
  it('swaps inside and outside margins correctly for page 1 (recto) and page 2 (verso)', () => {
    const doc = createDocument('letter');
    doc.meta.margins = {
      topMm: 15,
      bottomMm: 15,
      insideMm: 20,
      outsideMm: 10,
    };

    // Page 1 (index 0, pageNumber 1 - Recto)
    const marginsPage1 = margins(doc, 0);
    expect(marginsPage1.topMm).toBe(15);
    expect(marginsPage1.bottomMm).toBe(15);
    expect(marginsPage1.leftMm).toBe(20); // inside on left for recto
    expect(marginsPage1.rightMm).toBe(10); // outside on right for recto

    // Page 2 (index 1, pageNumber 2 - Verso)
    const marginsPage2 = margins(doc, 1);
    expect(marginsPage2.topMm).toBe(15);
    expect(marginsPage2.bottomMm).toBe(15);
    expect(marginsPage2.leftMm).toBe(10); // outside on left for verso
    expect(marginsPage2.rightMm).toBe(20); // inside on right for verso
  });

  it('adds gutterMm clearance dynamically based on document page count', () => {
    const doc = createDocument('6x9');
    doc.meta.margins = {
      topMm: 12.7,
      bottomMm: 12.7,
      insideMm: 15.0,
      outsideMm: 10.0,
    };

    // Populate with 100 pages (bracket 24-150: gutter is 9.5 mm)
    doc.pages = Array.from({ length: 100 }, (_, i) => ({
      id: `p-${i + 1}`,
      role: 'body',
      elements: [],
    }));

    const expectedGutter = gutterMm(100); // 9.5 mm
    expect(expectedGutter).toBe(9.5);

    // Page 1 (Recto): inside on left -> insideMm (15.0) + gutter (9.5) = 24.5 mm
    const mRecto = margins(doc, 0);
    expect(mRecto.leftMm).toBe(15.0 + expectedGutter);
    expect(mRecto.rightMm).toBe(10.0);

    // Page 2 (Verso): inside on right -> insideMm (15.0) + gutter (9.5) = 24.5 mm
    const mVerso = margins(doc, 1);
    expect(mVerso.leftMm).toBe(10.0);
    expect(mVerso.rightMm).toBe(15.0 + expectedGutter);
  });

  it('maintains computeMargins alias identical to margins', () => {
    expect(computeMargins).toBe(margins);
  });
});
