import { describe, it, expect } from 'vitest';
import { validateImage, calculateEffectiveDpi } from '../src/image';

describe('Image Validation & DPI (F3-B7)', () => {
  it('accepts valid PNG and extracts dimensions from IHDR', () => {
    // PNG Header + IHDR chunk (12 bytes) + Width(4) + Height(4)
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, // Header
      0x00, 0x00, 0x00, 0x0d, // Chunk length
      0x49, 0x48, 0x44, 0x52, // IHDR
      0x00, 0x00, 0x02, 0x58, // Width: 600
      0x00, 0x00, 0x01, 0x90, // Height: 400
    ]);
    const res = validateImage(png);
    expect(res.valid).toBe(true);
    expect(res.widthPx).toBe(600);
    expect(res.heightPx).toBe(400);
    expect(res.mime).toBe('image/png');
  });

  it('rejects files exceeding 5 MiB', () => {
    const big = new Uint8Array(5 * 1024 * 1024 + 1);
    const res = validateImage(big);
    expect(res.valid).toBe(false);
    expect(res.error).toBe('image.tooLarge');
  });

  it('rejects SVG, GIF, WebP via magic bytes', () => {
    const svg = new TextEncoder().encode('<svg xmlns="...">');
    expect(validateImage(svg).valid).toBe(false);
    const gif = new Uint8Array([0x47, 0x49, 0x46, 0x38]);
    expect(validateImage(gif).valid).toBe(false);
  });

  it('calculates effective DPI correctly: 1200 px at 50.8 mm = 600 dpi', () => {
    // 50.8 mm = 2 inches. 1200 px / 2 in = 600 dpi.
    expect(calculateEffectiveDpi(1200, 50.8)).toBe(600);
    // 300 px at 50.8 mm = 150 dpi
    expect(calculateEffectiveDpi(300, 50.8)).toBe(150);
  });
});
