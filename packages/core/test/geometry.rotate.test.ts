import { describe, it, expect } from 'vitest';
import { rotationFromPointer } from '../src/geometry';

describe('Geometry: rotationFromPointer (F3-B4)', () => {
  const center = { x: 100, y: 100 };
  const radius = 50;

  it('yields 0°, 90°, 180°, 270° at the four cardinal directions', () => {
    // North (12 o'clock, y < cy) -> 0°
    const north = { x: 100, y: 100 - radius };
    expect(rotationFromPointer(center, north)).toBe(0);

    // East (3 o'clock, x > cx) -> 90°
    const east = { x: 100 + radius, y: 100 };
    expect(rotationFromPointer(center, east)).toBe(90);

    // South (6 o'clock, y > cy) -> 180°
    const south = { x: 100, y: 100 + radius };
    expect(rotationFromPointer(center, south)).toBe(180);

    // West (9 o'clock, x < cx) -> 270°
    const west = { x: 100 - radius, y: 100 };
    expect(rotationFromPointer(center, west)).toBe(270);
  });

  it('snaps accurately to exact 15° multiples when shiftKey is true', () => {
    // 37° pointer without shift yields 37
    const rad37 = (37 * Math.PI) / 180;
    const p37 = {
      x: center.x + radius * Math.sin(rad37),
      y: center.y - radius * Math.cos(rad37),
    };
    expect(rotationFromPointer(center, p37)).toBe(37);

    // 37° with shiftKey: closer to 30° (diff 7) than 45° (diff 8) -> snaps to 30°
    expect(rotationFromPointer(center, p37, { shiftKey: true })).toBe(30);

    // 38° with shiftKey: closer to 45° (diff 7) than 30° (diff 8) -> snaps to 45°
    const rad38 = (38 * Math.PI) / 180;
    const p38 = {
      x: center.x + radius * Math.sin(rad38),
      y: center.y - radius * Math.cos(rad38),
    };
    expect(rotationFromPointer(center, p38, { shiftKey: true })).toBe(45);

    // 22° with shiftKey: 22 / 15 = 1.466 -> snaps to 15°
    const rad22 = (22 * Math.PI) / 180;
    const p22 = {
      x: center.x + radius * Math.sin(rad22),
      y: center.y - radius * Math.cos(rad22),
    };
    expect(rotationFromPointer(center, p22, { shiftKey: true })).toBe(15);

    // 23° with shiftKey: 23 / 15 = 1.533 -> snaps to 30°
    const rad23 = (23 * Math.PI) / 180;
    const p23 = {
      x: center.x + radius * Math.sin(rad23),
      y: center.y - radius * Math.cos(rad23),
    };
    expect(rotationFromPointer(center, p23, { shiftKey: true })).toBe(30);

    // 7° with shiftKey: snaps to 0°
    const rad7 = (7 * Math.PI) / 180;
    const p7 = {
      x: center.x + radius * Math.sin(rad7),
      y: center.y - radius * Math.cos(rad7),
    };
    expect(rotationFromPointer(center, p7, { shiftKey: true })).toBe(0);
  });

  it('always normalizes results to the [0, 360) range', () => {
    // Test full 360-degree sweep at 1-degree increments
    for (let angle = 0; angle < 360; angle++) {
      const rad = (angle * Math.PI) / 180;
      const pointer = {
        x: center.x + radius * Math.sin(rad),
        y: center.y - radius * Math.cos(rad),
      };
      const result = rotationFromPointer(center, pointer);
      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThan(360);
      expect(result).toBe(angle);

      const shiftResult = rotationFromPointer(center, pointer, { shiftKey: true });
      expect(shiftResult).toBeGreaterThanOrEqual(0);
      expect(shiftResult).toBeLessThan(360);
      expect(shiftResult % 15).toBe(0);
    }
  });
});
