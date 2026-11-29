import { describe, it, expect } from 'vitest';
import { createDocument } from '../src/schema/createDocument';
import { spineWidthMm } from '../src/book/spine';
import { adjustCoverForSpine } from '../src/book/cover';
import { TextElement } from '../src/schema';

describe('F4-6 Cover Spine Adjustment', () => {
  it('shifts only front panel elements by spine delta when page count increases by 100', () => {
    const doc = createDocument('6x9');
    doc.pages = Array.from({ length: 100 }).map((_, i) => ({
      id: `page-${i}`,
      role: 'body',
      elements: [],
    }));

    const trimW = doc.meta.trim.widthMm;
    const initialSpine = spineWidthMm(100, doc.meta.paper);

    const backElement: TextElement = {
      id: 'back-desc',
      type: 'text',
      x: 30,
      y: 40,
      w: 80,
      h: 20,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Sinopsis Belakang',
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

    const frontXInitial = trimW + initialSpine + 25;
    const frontElement: TextElement = {
      id: 'front-title',
      type: 'text',
      x: frontXInitial,
      y: 50,
      w: 100,
      h: 30,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Judul Utama',
      fontFamily: 'sans',
      fontSizePt: 24,
      lineHeight: 1.2,
      letterSpacingPt: 0,
      bold: true,
      italic: false,
      underline: false,
      caps: false,
      align: 'center',
      color: '#000000',
    };

    doc.cover = {
      page: {
        id: 'cover-page',
        role: 'cover',
        elements: [backElement, frontElement],
      },
      spineMm: initialSpine,
    };

    // Add 100 pages
    for (let i = 100; i < 200; i++) {
      doc.pages.push({
        id: `page-${i}`,
        role: 'body',
        elements: [],
      });
    }

    const targetSpine = spineWidthMm(200, doc.meta.paper);
    const expectedDelta = targetSpine - initialSpine;
    expect(expectedDelta).toBeGreaterThan(0);

    // Run adjustCoverForSpine
    const adjustedDoc = adjustCoverForSpine(doc);

    expect(adjustedDoc.cover).toBeDefined();
    expect(adjustedDoc.cover!.spineMm).toBeCloseTo(targetSpine, 4);

    const adjustedBack = adjustedDoc.cover!.page.elements.find((e) => e.id === 'back-desc')!;
    const adjustedFront = adjustedDoc.cover!.page.elements.find((e) => e.id === 'front-title')!;

    // Back element must not move
    expect(adjustedBack.x).toBe(30);

    // Front element must move by exact delta
    expect(adjustedFront.x).toBeCloseTo(frontXInitial + expectedDelta, 3);

    // Idempotent: calling twice produces identical state
    const secondAdjust = adjustCoverForSpine(adjustedDoc);
    const secondFront = secondAdjust.cover!.page.elements.find((e) => e.id === 'front-title')!;
    expect(secondFront.x).toBe(adjustedFront.x);
    expect(secondAdjust.cover!.spineMm).toBe(adjustedDoc.cover!.spineMm);
  });
});
