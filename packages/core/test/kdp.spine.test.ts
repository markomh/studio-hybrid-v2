import { describe, it, expect } from 'vitest';
import { spineWidthMm } from '../src/book/spine';

describe('F4-1 kdp spine calculation', () => {
  it('calculates spine width for 100 white pages to 5.720 mm (±0.001)', () => {
    const width = spineWidthMm(100, 'white');
    expect(width).toBeCloseTo(5.720, 2);
    expect(Math.abs(width - 5.720)).toBeLessThanOrEqual(0.001);
  });

  it('calculates spine width for 100 cream pages to 6.350 mm', () => {
    const width = spineWidthMm(100, 'cream');
    expect(width).toBeCloseTo(6.350, 3);
  });

  it('enforces minimum spine thickness of 1.524 mm (0.06 in) for 20 white pages', () => {
    const width = spineWidthMm(20, 'white');
    // 20 * 0.002252 = 0.04504 in < 0.06 in. 0.06 * 25.4 = 1.524 mm
    expect(width).toBeCloseTo(1.524, 3);
  });

  it('defaults to white paper when not specified', () => {
    const widthDefault = spineWidthMm(100);
    const widthWhite = spineWidthMm(100, 'white');
    expect(widthDefault).toBe(widthWhite);
  });
});
