import { describe, it, expect } from 'vitest';
import {
  computeAlignDeltas,
  computeDistributeDeltas,
  resolveAlignReferenceRect,
  AlignableBox,
} from './align';
import { getElementBounds } from './bounds';

describe('Geometry Align & Distribute (packages/core)', () => {
  const pageRect = { x: 0, y: 0, w: 200, h: 300 };
  const safeMarginRect = { x: 20, y: 15, w: 160, h: 270 };

  describe('resolveAlignReferenceRect', () => {
    it('defaults single element to safeMarginRect and supports toggling to pageRect', () => {
      const el: AlignableBox = { id: 'a', x: 50, y: 50, w: 40, h: 20 };
      expect(resolveAlignReferenceRect([el], pageRect, safeMarginRect)).toEqual(safeMarginRect);
      expect(resolveAlignReferenceRect([el], pageRect, safeMarginRect, 'page')).toEqual(pageRect);
    });

    it('defaults multi-selection to unified selection bounds and allows safe-margin/page', () => {
      const a: AlignableBox = { id: 'a', x: 30, y: 40, w: 20, h: 20 };
      const b: AlignableBox = { id: 'b', x: 100, y: 80, w: 30, h: 40 };
      expect(resolveAlignReferenceRect([a, b], pageRect, safeMarginRect)).toEqual({
        x: 30,
        y: 40,
        w: 100,
        h: 80,
      });
      expect(resolveAlignReferenceRect([a, b], pageRect, safeMarginRect, 'safe-margin')).toEqual(safeMarginRect);
      expect(resolveAlignReferenceRect([a, b], pageRect, safeMarginRect, 'page')).toEqual(pageRect);
    });
  });

  describe('computeAlignDeltas', () => {
    it('aligns unrotated element across all 6 directions relative to referenceRect', () => {
      const el: AlignableBox = { id: 'el-1', x: 50, y: 60, w: 40, h: 20 };

      expect(computeAlignDeltas([el], 'left', safeMarginRect)).toEqual([{ id: 'el-1', dx: -30, dy: 0 }]);
      expect(computeAlignDeltas([el], 'center-x', safeMarginRect)).toEqual([{ id: 'el-1', dx: 30, dy: 0 }]);
      expect(computeAlignDeltas([el], 'right', safeMarginRect)).toEqual([{ id: 'el-1', dx: 90, dy: 0 }]);
      expect(computeAlignDeltas([el], 'top', safeMarginRect)).toEqual([{ id: 'el-1', dx: 0, dy: -45 }]);
      expect(computeAlignDeltas([el], 'center-y', safeMarginRect)).toEqual([{ id: 'el-1', dx: 0, dy: 80 }]);
      expect(computeAlignDeltas([el], 'bottom', safeMarginRect)).toEqual([{ id: 'el-1', dx: 0, dy: 205 }]);
    });

    it('accounts for rotation using world AABB bounds via getElementBounds', () => {
      const rotated: AlignableBox = { id: 'rot-1', x: 50, y: 50, w: 40, h: 20, rotation: 90 };
      const bounds = getElementBounds(rotated);
      // 40x20 rotated 90deg around center (70,60) has world AABB x=60, y=40, w=20, h=40
      expect(bounds.x).toBeCloseTo(60, 4);
      expect(bounds.y).toBeCloseTo(40, 4);

      const deltas = computeAlignDeltas([rotated], 'left', safeMarginRect);
      // Aligning left edge of AABB (60) to safeMarginRect.x (20) requires dx = -40
      expect(deltas).toEqual([{ id: 'rot-1', dx: -40, dy: 0 }]);
    });

    it('skips locked elements and returns empty array when already aligned (no-op)', () => {
      const locked: AlignableBox = { id: 'l1', x: 50, y: 50, w: 20, h: 20, locked: true };
      const alreadyLeft: AlignableBox = { id: 'a1', x: 20, y: 50, w: 20, h: 20 };

      expect(computeAlignDeltas([locked, alreadyLeft], 'left', safeMarginRect)).toEqual([]);
    });
  });

  describe('computeDistributeDeltas', () => {
    it('returns empty for fewer than 3 unlocked elements', () => {
      const a: AlignableBox = { id: 'a', x: 10, y: 10, w: 20, h: 20 };
      const b: AlignableBox = { id: 'b', x: 80, y: 10, w: 20, h: 20 };
      const cLocked: AlignableBox = { id: 'c', x: 30, y: 10, w: 20, h: 20, locked: true };

      expect(computeDistributeDeltas([a, b], 'horizontal')).toEqual([]);
      expect(computeDistributeDeltas([a, b, cLocked], 'horizontal')).toEqual([]);
    });

    it('distributes 3+ elements with equal gaps horizontally and vertically', () => {
      const el1: AlignableBox = { id: '1', x: 10, y: 10, w: 20, h: 10 };
      const el2: AlignableBox = { id: '2', x: 35, y: 25, w: 30, h: 10 };
      const el3: AlignableBox = { id: '3', x: 110, y: 100, w: 20, h: 20 };

      // Horizontal: span 10..130 (120mm), occupied = 20+30+20 = 70mm, gap = 25mm
      // el2 target x = 10 + 20 + 25 = 55 -> dx = +20
      expect(computeDistributeDeltas([el1, el2, el3], 'horizontal')).toEqual([
        { id: '2', dx: 20, dy: 0 },
      ]);

      // Vertical: span 10..120 (110mm), occupied = 10+10+20 = 40mm, gap = 35mm
      // el2 target y = 10 + 10 + 35 = 55 -> dy = +30
      expect(computeDistributeDeltas([el1, el2, el3], 'vertical')).toEqual([
        { id: '2', dx: 0, dy: 30 },
      ]);
    });
  });
});
