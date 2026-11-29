import { describe, it, expect } from 'vitest';
import { Page, TextElement, marqueeSelect } from '../src';

describe('Geometry: marqueeSelect (F3-B3)', () => {
  it('correctly selects intersecting elements, skips hidden, and includes locked elements', () => {
    const el1: TextElement = {
      id: 'el-1',
      type: 'text',
      x: 10,
      y: 10,
      w: 30,
      h: 30,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'One',
      fontFamily: 'sans',
      fontSizePt: 12,
      lineHeight: 1.2,
      letterSpacingPt: 0,
      bold: false,
      italic: false,
      underline: false,
      caps: false,
      align: 'left',
      color: '#000',
    };

    const el2Locked: TextElement = {
      id: 'el-2-locked',
      type: 'text',
      x: 30,
      y: 10,
      w: 30,
      h: 30,
      rotation: 0,
      opacity: 1,
      locked: true, // locked
      hidden: false,
      text: 'Locked',
      fontFamily: 'sans',
      fontSizePt: 12,
      lineHeight: 1.2,
      letterSpacingPt: 0,
      bold: false,
      italic: false,
      underline: false,
      caps: false,
      align: 'left',
      color: '#000',
    };

    const el3Hidden: TextElement = {
      id: 'el-3-hidden',
      type: 'text',
      x: 20,
      y: 10,
      w: 30,
      h: 30,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: true, // hidden
      text: 'Hidden',
      fontFamily: 'sans',
      fontSizePt: 12,
      lineHeight: 1.2,
      letterSpacingPt: 0,
      bold: false,
      italic: false,
      underline: false,
      caps: false,
      align: 'left',
      color: '#000',
    };

    const el4Far: TextElement = {
      id: 'el-4-far',
      type: 'text',
      x: 100,
      y: 100,
      w: 30,
      h: 30,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Far',
      fontFamily: 'sans',
      fontSizePt: 12,
      lineHeight: 1.2,
      letterSpacingPt: 0,
      bold: false,
      italic: false,
      underline: false,
      caps: false,
      align: 'left',
      color: '#000',
    };

    const page: Page = {
      id: 'page-1',
      role: 'body',
      elements: [el1, el2Locked, el3Hidden, el4Far],
    };

    // Marquee covering [0, 0] to [50, 50]
    // Intersects el1, el2Locked, el3Hidden; el3Hidden should be skipped, el2Locked included.
    const selected = marqueeSelect(page, { x: 0, y: 0, w: 50, h: 50 });
    const selectedIds = selected.map((e) => e.id);

    expect(selectedIds).toContain('el-1');
    expect(selectedIds).toContain('el-2-locked');
    expect(selectedIds).not.toContain('el-3-hidden');
    expect(selectedIds).not.toContain('el-4-far');
    expect(selectedIds.length).toBe(2);

    // Marquee with inverted width/height (dragged right-to-left, bottom-to-top)
    const invertedSelected = marqueeSelect(page, { x: 50, y: 50, w: -50, h: -50 });
    expect(invertedSelected.map((e) => e.id)).toEqual(selectedIds);

    // Marquee that touches only el4Far
    const farSelected = marqueeSelect(page, { x: 90, y: 90, w: 20, h: 20 });
    expect(farSelected.map((e) => e.id)).toEqual(['el-4-far']);

    // Marquee in empty area
    const emptySelected = marqueeSelect(page, { x: 200, y: 200, w: 20, h: 20 });
    expect(emptySelected).toEqual([]);
  });

  it('intersects properly with rotated elements', () => {
    // 40x40 at (100, 100) rotated 45°, center (120, 120), top tip is at y ≈ 91.72
    const rotatedEl: TextElement = {
      id: 'rotated',
      type: 'text',
      x: 100,
      y: 100,
      w: 40,
      h: 40,
      rotation: 45,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Rotated',
      fontFamily: 'sans',
      fontSizePt: 12,
      lineHeight: 1.2,
      letterSpacingPt: 0,
      bold: false,
      italic: false,
      underline: false,
      caps: false,
      align: 'left',
      color: '#000',
    };

    const page: Page = {
      id: 'page-rot',
      role: 'body',
      elements: [rotatedEl],
    };

    // Marquee at (115, 90) with w=10, h=5 touches the top diamond tip
    const hitTop = marqueeSelect(page, { x: 115, y: 90, w: 10, h: 5 });
    expect(hitTop.map((e) => e.id)).toContain('rotated');

    // Marquee at (100, 100) with w=2, h=2 is in the cut-off corner (does not touch diamond)
    const missCorner = marqueeSelect(page, { x: 100, y: 100, w: 2, h: 2 });
    expect(missCorner.map((e) => e.id)).not.toContain('rotated');
  });
});
