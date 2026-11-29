import { describe, it, expect } from 'vitest';
import { createGroup, ungroup } from './group';
import { TextElement } from '../schema';

describe('grouping geometry', () => {
  const el1: TextElement = {
    id: '1',
    type: 'text',
    x: 10,
    y: 10,
    w: 20,
    h: 10,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    text: 'A',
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

  const el2: TextElement = {
    ...el1,
    id: '2',
    x: 40,
    y: 20,
    text: 'B',
  };

  it('createGroup calculates correct bounds and relative coordinates', () => {
    const group = createGroup([el1, el2], 'group1');
    expect(group.x).toBe(10);
    expect(group.y).toBe(10);
    expect(group.w).toBe(50); // (40+20) - 10 = 50
    expect(group.h).toBe(20); // (20+10) - 10 = 20

    expect(group.children[0].x).toBe(0);
    expect(group.children[0].y).toBe(0);
    expect(group.children[1].x).toBe(30);
    expect(group.children[1].y).toBe(10);
  });

  it('ungroup with 0 rotation returns elements to original state', () => {
    const group = createGroup([el1, el2], 'group1');
    const elements = ungroup(group);
    expect(elements[0]).toEqual(el1);
    expect(elements[1]).toEqual(el2);
  });

  it('ungroup with rotation absorbs rotation correctly', () => {
    const group = createGroup([el1, el2], 'group1');
    group.rotation = 90;
    
    // Group center is (10 + 50/2, 10 + 20/2) = (35, 20)
    // El1 center before rotation: (10 + 20/2, 10 + 10/2) = (20, 15)
    // Relative to group center: (-15, -5)
    // Rotated 90 deg: x' = -(-5) = 5, y' = -15
    // World center: (35 + 5, 20 - 15) = (40, 5)
    // El1 top-left: (40 - 20/2, 5 - 10/2) = (30, 0)

    const elements = ungroup(group);
    expect(elements[0].rotation).toBe(90);
    expect(elements[0].x).toBeCloseTo(30);
    expect(elements[0].y).toBeCloseTo(0);

    // El2 center before rotation: (40 + 20/2, 20 + 10/2) = (50, 25)
    // Relative to group center: (15, 5)
    // Rotated 90 deg: x' = -5, y' = 15
    // World center: (35 - 5, 20 + 15) = (30, 35)
    // El2 top-left: (30 - 20/2, 35 - 10/2) = (20, 30)
    expect(elements[1].rotation).toBe(90);
    expect(elements[1].x).toBeCloseTo(20);
    expect(elements[1].y).toBeCloseTo(30);
  });
});
