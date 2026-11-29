import { describe, it, expect } from 'vitest';
import { createDocument } from '../src/schema/createDocument';
import { createDefaultCover, coverGeometry } from '../src/book/cover';
import { TextElement } from '../src/schema';

describe('F4-6 Cover Spine Text', () => {
  it('does not create spine text and returns warning when document has 50 pages (< 79 pages)', () => {
    const doc = createDocument('6x9');
    doc.pages = Array.from({ length: 50 }).map((_, i) => ({
      id: `p-${i}`,
      role: 'body',
      elements: [],
    }));

    const result = createDefaultCover(doc);
    expect(result.warning).toBeDefined();
    expect(result.warning).toMatch(/79/);

    const spineEl = result.cover.page.elements.find((e) => e.id === 'cover-spine-title');
    expect(spineEl).toBeUndefined();

    // Front and back elements still created
    const frontEl = result.cover.page.elements.find((e) => e.id === 'cover-front-title');
    const backEl = result.cover.page.elements.find((e) => e.id === 'cover-back-desc');
    expect(frontEl).toBeDefined();
    expect(backEl).toBeDefined();
  });

  it('creates spine text with 90 degree rotation within spine boundaries when document has 100 pages', () => {
    const doc = createDocument('6x9');
    doc.pages = Array.from({ length: 100 }).map((_, i) => ({
      id: `p-${i}`,
      role: 'body',
      elements: [],
    }));

    const result = createDefaultCover(doc);
    expect(result.warning).toBeUndefined();

    const spineEl = result.cover.page.elements.find((e) => e.id === 'cover-spine-title') as TextElement | undefined;
    expect(spineEl).toBeDefined();
    expect(spineEl?.rotation).toBe(90);

    const geom = coverGeometry(doc.meta, 100);
    // Spine element must be placed inside spine panel [geom.spineX, geom.spineX + geom.spineWidthMm]
    expect(spineEl!.x).toBeGreaterThanOrEqual(geom.spineX - 1);
    expect(spineEl!.x).toBeLessThanOrEqual(geom.spineX + geom.spineWidthMm + 1);
  });
});
