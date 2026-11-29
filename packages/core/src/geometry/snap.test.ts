import { describe, it, expect } from 'vitest';
import { snap, snapToGrid, computeSnap, SnapTarget } from './snap';
import { RectMm } from './types';

describe('snap', () => {
  const targets: SnapTarget[] = [
    { value: 0, orientation: 'v' }, // Left trim
    { value: 100, orientation: 'v' }, // Right trim
    { value: 0, orientation: 'h' }, // Top trim
    { value: 150, orientation: 'h' }, // Bottom trim
    { value: 50, orientation: 'v' }, // V Center
    { value: 75, orientation: 'h' }, // H Center
    { value: 10, orientation: 'v' }, // Left margin
  ];

  const threshold = 5;

  it('snaps to left trim when close', () => {
    const box: RectMm = { x: 2, y: 20, w: 10, h: 10 };
    const result = snap(box, targets, threshold);
    expect(result.dx).toBe(-2);
    expect(result.guides).toContainEqual({ pos: 0, orientation: 'v' });
  });

  it('snaps to right edge when close', () => {
    const box: RectMm = { x: 88, y: 20, w: 10, h: 10 };
    const result = snap(box, targets, threshold);
    expect(result.dx).toBe(2); // 88 + 10 = 98 -> snaps to 100
    expect(result.guides).toContainEqual({ pos: 100, orientation: 'v' });
  });

  it('snaps center to center', () => {
    const box: RectMm = { x: 44, y: 70, w: 10, h: 10 };
    const result = snap(box, targets, threshold);
    // x center is 44 + 5 = 49 -> snaps to 50 (target v center)
    // y center is 70 + 5 = 75 -> snaps to 75 (target h center)
    expect(result.dx).toBe(1);
    expect(result.dy).toBe(0); // already at 75 center
    expect(result.guides).toContainEqual({ pos: 50, orientation: 'v' });
    expect(result.guides).toContainEqual({ pos: 75, orientation: 'h' });
  });

  it('does not snap when outside threshold', () => {
    const box: RectMm = { x: 20, y: 20, w: 10, h: 10 };
    const result = snap(box, targets, threshold);
    expect(result.dx).toBe(0);
    expect(result.dy).toBe(0);
    expect(result.guides).toHaveLength(0);
  });

  it('chooses the closest target when multiple are within threshold', () => {
    const multiTargets: SnapTarget[] = [
      { value: 10, orientation: 'v' },
      { value: 12, orientation: 'v' },
    ];
    const box: RectMm = { x: 10.5, y: 0, w: 10, h: 10 };
    const result = snap(box, multiTargets, 5);
    expect(result.dx).toBe(-0.5); // 10 is closer than 12
    expect(result.guides).toEqual([{ pos: 10, orientation: 'v' }]);
  });
});

describe('snapToGrid', () => {
  it('snaps leading edges to nearest gridSizeMm multiple within threshold', () => {
    const box: RectMm = { x: 11.2, y: 18.9, w: 21.3, h: 13.6 };
    // x=11.2 -> 10 (-1.2); x+w=32.5 (2.5mm away, > threshold 2)
    // y=18.9 -> 20 (+1.1); y+h=32.5 (2.5mm away, > threshold 2)
    const result = snapToGrid(box, 5, 2);
    expect(result.dx).toBeCloseTo(-1.2, 5); // 11.2 -> 10
    expect(result.dy).toBeCloseTo(1.1, 5); // 18.9 -> 20
    expect(result.guides).toContainEqual({ pos: 10, orientation: 'v', kind: 'grid' });
    expect(result.guides).toContainEqual({ pos: 20, orientation: 'h', kind: 'grid' });
  });

  it('snaps right or bottom edge when closer to grid line than leading edge', () => {
    const box: RectMm = { x: 12.2, y: 20, w: 17.1, h: 10 };
    // x = 12.2 (2.2mm from 10, 2.8mm from 15); x+w = 29.3 (0.7mm from 30)
    const result = snapToGrid(box, 5, 1.5);
    expect(result.dx).toBeCloseTo(0.7, 5);
    expect(result.dy).toBe(0);
    expect(result.guides).toContainEqual({ pos: 30, orientation: 'v', kind: 'grid' });
  });

  it('returns zero delta when gridSizeMm <= 0 or outside threshold', () => {
    const box: RectMm = { x: 12.5, y: 12.5, w: 10, h: 10 };
    expect(snapToGrid(box, 0, 2)).toEqual({ dx: 0, dy: 0, guides: [] });
    expect(snapToGrid(box, 5, 1)).toEqual({ dx: 0, dy: 0, guides: [] });
  });
});

describe('computeSnap', () => {
  const smartTargets: SnapTarget[] = [
    { value: 50, orientation: 'v', spanStart: 10, spanEnd: 80 },
    { value: 75, orientation: 'h', spanStart: 20, spanEnd: 90 },
  ];

  it('returns zero snap when both smartAlign and snapToGrid are disabled', () => {
    const box: RectMm = { x: 49, y: 74, w: 10, h: 10 };
    const result = computeSnap(box, smartTargets, {
      smartAlign: false,
      snapToGrid: false,
      gridSizeMm: 5,
      thresholdMm: 3,
    });
    expect(result).toEqual({ dx: 0, dy: 0, guides: [] });
  });

  it('returns smart guides with span bounds when smartAlign is enabled', () => {
    const box: RectMm = { x: 49, y: 20, w: 10, h: 10 };
    const result = computeSnap(box, smartTargets, {
      smartAlign: true,
      snapToGrid: false,
      thresholdMm: 2,
    });
    expect(result.dx).toBe(1);
    expect(result.guides).toEqual([
      { pos: 50, orientation: 'v', kind: 'smart', spanStart: 10, spanEnd: 80 },
    ]);
  });

  it('uses closest snap per axis when both smartAlign and snapToGrid are enabled', () => {
    // At x=49.3, smart target is 50 (diff +0.7) -> smart wins on X.
    // At y=18.2, h=14.3 -> y+h=32.5 (outside threshold), so y=18.2 -> 20 (+1.8) via grid wins on Y!
    const box: RectMm = { x: 49.3, y: 18.2, w: 13.2, h: 14.3 };
    const result = computeSnap(box, smartTargets, {
      smartAlign: true,
      snapToGrid: true,
      gridSizeMm: 5,
      thresholdMm: 2,
    });
    expect(result.dx).toBeCloseTo(0.7, 5);
    expect(result.dy).toBeCloseTo(1.8, 5);
    expect(result.guides.some((g) => g.orientation === 'v' && g.kind === 'smart')).toBe(true);
    expect(result.guides.some((g) => g.orientation === 'h' && g.kind === 'grid')).toBe(true);
  });
});

