import { describe, it, expect } from 'vitest';
import { Page, TextElement, hitTest, isPointInElement } from '../src';

describe('Geometry: hitTest & isPointInElement (F3-B3)', () => {
  it('identifies topmost element according to z-order', () => {
    const bottomEl: TextElement = {
      id: 'bottom',
      type: 'text',
      x: 10,
      y: 10,
      w: 50,
      h: 50,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Bottom',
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

    const topEl: TextElement = {
      id: 'top',
      type: 'text',
      x: 20,
      y: 20,
      w: 50,
      h: 50,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Top',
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
      elements: [bottomEl, topEl],
    };

    // Point in overlap area (30, 30) hits topmost element
    const hit = hitTest(page, { x: 30, y: 30 });
    expect(hit?.id).toBe('top');

    // Point in bottomEl only (15, 15) hits bottomEl
    const hitBottom = hitTest(page, { x: 15, y: 15 });
    expect(hitBottom?.id).toBe('bottom');

    // Point outside both returns undefined
    const hitNone = hitTest(page, { x: 100, y: 100 });
    expect(hitNone).toBeUndefined();
  });

  it('skips hidden elements in hitTest', () => {
    const bottomEl: TextElement = {
      id: 'bottom',
      type: 'text',
      x: 10,
      y: 10,
      w: 50,
      h: 50,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Bottom',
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

    const topHiddenEl: TextElement = {
      ...bottomEl,
      id: 'top-hidden',
      hidden: true,
    };

    const page: Page = {
      id: 'page-1',
      role: 'body',
      elements: [bottomEl, topHiddenEl],
    };

    const hit = hitTest(page, { x: 20, y: 20 });
    expect(hit?.id).toBe('bottom');
  });

  it('correctly handles 45-degree rotated square: axis-aligned corner does NOT hit, interior of rotated diamond hits', () => {
    // Square of 40x40 at (100, 100), center is (120, 120).
    // Half-diagonal = 20 * sqrt(2) ≈ 28.28 mm.
    // Axis-aligned bounding box extends from 120 - 28.28 = 91.72 to 148.28.
    const diamondEl: TextElement = {
      id: 'diamond',
      type: 'text',
      x: 100,
      y: 100,
      w: 40,
      h: 40,
      rotation: 45,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Diamond',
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

    // Point (102, 102) is inside the unrotated box [100, 140] and inside AABB,
    // but in a 45-degree rotated square it is in the corner that got cut off.
    expect(isPointInElement(diamondEl, { x: 102, y: 102 })).toBe(false);

    // Center (120, 120) definitely hits
    expect(isPointInElement(diamondEl, { x: 120, y: 120 })).toBe(true);

    // Top tip is at (120, 120 - 20*sqrt(2)) = (120, 91.72).
    // Point (120, 95) is along the vertical axis near the top tip, inside rotated shape!
    expect(isPointInElement(diamondEl, { x: 120, y: 95 })).toBe(true);

    // Right tip is at (120 + 20*sqrt(2), 120) = (148.28, 120).
    // Point (145, 120) is inside rotated shape
    expect(isPointInElement(diamondEl, { x: 145, y: 120 })).toBe(true);

    // Corner (100, 100) of original box is outside
    expect(isPointInElement(diamondEl, { x: 100, y: 100 })).toBe(false);

    const page: Page = {
      id: 'p1',
      role: 'body',
      elements: [diamondEl],
    };

    expect(hitTest(page, { x: 102, y: 102 })).toBeUndefined();
    expect(hitTest(page, { x: 120, y: 95 })?.id).toBe('diamond');
  });
});
