import { describe, it, expect } from 'vitest';
import { coverGeometry } from '../src/book/cover';

describe('F4-1 kdp cover geometry', () => {
  it('calculates total dimensions for 6x9 in (152.4 x 228.6 mm) with 100 white pages', () => {
    const meta = {
      trim: {
        preset: '6x9' as const,
        widthMm: 152.4,
        heightMm: 228.6,
      },
      paper: 'white' as const,
    };

    const geometry = coverGeometry(meta, 100);

    // Total width: 152.4 * 2 + 5.72008 + 2 * 3.175 = 316.87008 mm (±0.01)
    expect(geometry.totalWidthMm).toBeCloseTo(316.87, 2);
    expect(Math.abs(geometry.totalWidthMm - 316.87)).toBeLessThanOrEqual(0.01);

    // Total height: 228.6 + 2 * 3.175 = 234.95 mm
    expect(geometry.totalHeightMm).toBeCloseTo(234.95, 2);
    expect(geometry.trimWidthMm).toBe(152.4);
    expect(geometry.trimHeightMm).toBe(228.6);
  });

  it('ensures backX, spineX, and frontX are contiguous without any gap', () => {
    const meta = {
      trim: {
        preset: '6x9' as const,
        widthMm: 152.4,
        heightMm: 228.6,
      },
      paper: 'white' as const,
    };

    const geometry = coverGeometry(meta, 100);

    expect(geometry.backX).toBe(0);
    expect(geometry.spineX).toBeCloseTo(geometry.backX + geometry.trimWidthMm, 6);
    expect(geometry.frontX).toBeCloseTo(geometry.spineX + geometry.spineWidthMm, 6);
    expect(geometry.wrapTrimWidthMm).toBeCloseTo(geometry.frontX + geometry.trimWidthMm, 6);
  });

  it('places barcodeRect within the bottom-right of the back cover panel inside trim bounds', () => {
    const meta = {
      trim: {
        preset: '6x9' as const,
        widthMm: 152.4,
        heightMm: 228.6,
      },
      paper: 'white' as const,
    };

    const geometry = coverGeometry(meta, 100);
    const { barcodeRect, trimWidthMm, trimHeightMm } = geometry;

    // Barcode dimensions must be positive
    expect(barcodeRect.w).toBeGreaterThan(0);
    expect(barcodeRect.h).toBeGreaterThan(0);

    // Within back cover horizontal bounds [0, trimWidthMm]
    expect(barcodeRect.x).toBeGreaterThanOrEqual(0);
    expect(barcodeRect.x + barcodeRect.w).toBeLessThanOrEqual(trimWidthMm);

    // Within trim height bounds [0, trimHeightMm]
    expect(barcodeRect.y).toBeGreaterThanOrEqual(0);
    expect(barcodeRect.y + barcodeRect.h).toBeLessThanOrEqual(trimHeightMm);

    // Positioned in bottom-right quadrant of back cover
    expect(barcodeRect.x).toBeGreaterThan(trimWidthMm / 2);
    expect(barcodeRect.y).toBeGreaterThan(trimHeightMm / 2);
  });
});
