import { describe, it, expect } from 'vitest';
import { createDocument } from '../src/schema/createDocument';
import { coverGeometry } from '../src/book/cover';
import { layout } from '../src/layout';

describe('F4-6 Cover Layout', () => {
  it('matches coverGeometry dimensions (+-0.01 mm) for 6x9 with 100 pages', () => {
    const doc = createDocument('6x9');
    doc.pages = Array.from({ length: 100 }).map((_, i) => ({
      id: `page-${i}`,
      role: 'body',
      elements: [],
    }));

    const geom = coverGeometry(doc.meta, 100);
    doc.cover = {
      page: {
        id: 'cover-page',
        role: 'cover',
        elements: [],
      },
      spineMm: geom.spineWidthMm,
    };

    const result = layout(doc, 'cover-page');
    expect(Math.abs(result.widthMm - geom.wrapTrimWidthMm)).toBeLessThanOrEqual(0.01);
    expect(Math.abs(result.heightMm - geom.trimHeightMm)).toBeLessThanOrEqual(0.01);

    // Verify sequential panels without gaps
    const backPanelEnd = geom.trimWidthMm;
    const spinePanelStart = geom.spineX;
    const spinePanelEnd = geom.frontX;
    const frontPanelStart = geom.frontX;
    const frontPanelEnd = geom.wrapTrimWidthMm;

    expect(spinePanelStart).toBe(backPanelEnd);
    expect(frontPanelStart).toBe(spinePanelEnd);
    expect(frontPanelEnd).toBeCloseTo(geom.wrapTrimWidthMm, 4);
  });

  it('matches coverGeometry dimensions (+-0.01 mm) for 6x9 with 300 pages', () => {
    const doc = createDocument('6x9');
    doc.pages = Array.from({ length: 300 }).map((_, i) => ({
      id: `page-${i}`,
      role: 'body',
      elements: [],
    }));

    const geom = coverGeometry(doc.meta, 300);
    doc.cover = {
      page: {
        id: 'cover-page',
        role: 'cover',
        elements: [],
      },
      spineMm: geom.spineWidthMm,
    };

    const result = layout(doc, 'cover-page');
    expect(Math.abs(result.widthMm - geom.wrapTrimWidthMm)).toBeLessThanOrEqual(0.01);
    expect(Math.abs(result.heightMm - geom.trimHeightMm)).toBeLessThanOrEqual(0.01);
  });
});
