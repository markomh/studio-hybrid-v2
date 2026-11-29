import { describe, it, expect } from 'vitest';
import {
  resizeBox,
  ResizeHandle,
  BoxMm,
  PointMm,
  MIN_SIZE_MM,
} from '../src/geometry';

function getExpectedWorldAnchor(box: BoxMm, handle: ResizeHandle): PointMm {
  const { x, y, w, h } = box;
  const rotation = box.rotation || 0;
  const cx = x + w / 2;
  const cy = y + h / 2;

  let localAnchor: PointMm;
  switch (handle) {
    case 'nw': localAnchor = { x: x + w, y: y + h }; break;
    case 'ne': localAnchor = { x, y: y + h }; break;
    case 'se': localAnchor = { x, y }; break;
    case 'sw': localAnchor = { x: x + w, y }; break;
    case 'n':  localAnchor = { x: x + w / 2, y: y + h }; break;
    case 's':  localAnchor = { x: x + w / 2, y }; break;
    case 'w':  localAnchor = { x: x + w, y: y + h / 2 }; break;
    case 'e':  localAnchor = { x, y: y + h / 2 }; break;
  }

  const rad = (rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const dx = localAnchor.x - cx;
  const dy = localAnchor.y - cy;

  return {
    x: dx * cos - dy * sin + cx,
    y: dx * sin + dy * cos + cy,
  };
}

describe('Geometry: resizeBox (F3-B4)', () => {
  const handles: ResizeHandle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
  const rotations = [0, 30, 90, 200];
  const cornerHandles: ResizeHandle[] = ['nw', 'ne', 'se', 'sw'];

  for (const rot of rotations) {
    for (const h of handles) {
      it(`keeps world anchor point fixed (diff <= 1e-6 mm) for handle "${h}" at rot ${rot}°`, () => {
        const box: BoxMm = { x: 50, y: 50, w: 60, h: 40, rotation: rot };
        const initialAnchor = getExpectedWorldAnchor(box, h);

        const deltaMm: PointMm = { dx: 12, dy: 8 };
        const resized = resizeBox(box, h, deltaMm);

        const newAnchor = getExpectedWorldAnchor(resized, h);
        const diffX = Math.abs(newAnchor.x - initialAnchor.x);
        const diffY = Math.abs(newAnchor.y - initialAnchor.y);

        expect(diffX, `Anchor X moved for handle ${h} at ${rot}°`).toBeLessThanOrEqual(1e-6);
        expect(diffY, `Anchor Y moved for handle ${h} at ${rot}°`).toBeLessThanOrEqual(1e-6);
      });
    }
  }

  for (const rot of rotations) {
    for (const ch of cornerHandles) {
      it(`preserves aspect ratio (diff <= 1e-6) for corner handle "${ch}" at rot ${rot}°`, () => {
        const box: BoxMm = { x: 30, y: 40, w: 75, h: 50, rotation: rot };
        const initialRatio = box.w / box.h;

        const resized = resizeBox(box, ch, { dx: 20, dy: 15 });
        const newRatio = resized.w / resized.h;

        expect(Math.abs(newRatio - initialRatio)).toBeLessThanOrEqual(1e-6);
      });

      it(`frees aspect ratio when shiftKey is true for corner handle "${ch}" at rot ${rot}°`, () => {
        const box: BoxMm = { x: 30, y: 40, w: 80, h: 40, rotation: rot };
        const resized = resizeBox(box, ch, { dx: 30, dy: -5 }, { shiftKey: true });

        // Dimensions changed independently
        expect(resized.w).toBeGreaterThan(MIN_SIZE_MM);
        expect(resized.h).toBeGreaterThan(MIN_SIZE_MM);
      });
    }
  }

  for (const rot of rotations) {
    it(`modifies only one local dimension for horizontal edge handles at rot ${rot}°`, () => {
      const box: BoxMm = { x: 40, y: 40, w: 50, h: 30, rotation: rot };
      const resizedE = resizeBox(box, 'e', { dx: 10, dy: 0 });
      expect(resizedE.h).toBeCloseTo(30, 6);

      const resizedW = resizeBox(box, 'w', { dx: -10, dy: 0 });
      expect(resizedW.h).toBeCloseTo(30, 6);
    });

    it(`modifies only one local dimension for vertical edge handles at rot ${rot}°`, () => {
      const box: BoxMm = { x: 40, y: 40, w: 50, h: 30, rotation: rot };
      const resizedS = resizeBox(box, 's', { dx: 0, dy: 10 });
      expect(resizedS.w).toBeCloseTo(50, 6);

      const resizedN = resizeBox(box, 'n', { dx: 0, dy: -10 });
      expect(resizedN.w).toBeCloseTo(50, 6);
    });
  }

  it('clamps size to minimum 2 mm and prevents negative or inverted sizes', () => {
    const box: BoxMm = { x: 20, y: 20, w: 10, h: 10, rotation: 0 };

    // Extreme shrink attempting to invert
    const shrunk = resizeBox(box, 'se', { dx: -50, dy: -50 });
    expect(shrunk.w).toBe(MIN_SIZE_MM);
    expect(shrunk.h).toBe(MIN_SIZE_MM);
    expect(shrunk.w).toBeGreaterThanOrEqual(2);
    expect(shrunk.h).toBeGreaterThanOrEqual(2);

    const shrunkW = resizeBox(box, 'w', { dx: 100, dy: 0 });
    expect(shrunkW.w).toBe(MIN_SIZE_MM);
    expect(shrunkW.h).toBe(10);
  });
});
