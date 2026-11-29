import { describe, it, expect } from 'vitest';
import { gutterMm, KdpPageCountOutOfRangeError } from '../src/book/gutter';
import { kdpData } from '../src/book/kdp-data';

describe('F4-1 kdp gutter rules', () => {
  it('returns exact gutterMm for every bracket in gutterTable at both lower and upper bounds', () => {
    for (const bracket of kdpData.gutterTable) {
      const lowerGutter = gutterMm(bracket.fromPages);
      const upperGutter = gutterMm(bracket.toPages);

      expect(lowerGutter).toBe(bracket.gutterMm);
      expect(upperGutter).toBe(bracket.gutterMm);
    }
  });

  it('throws typed KdpPageCountOutOfRangeError when pageCount is below minPages', () => {
    expect(() => gutterMm(kdpData.minPages - 1)).toThrow(KdpPageCountOutOfRangeError);
    expect(() => gutterMm(0)).toThrow(KdpPageCountOutOfRangeError);
    expect(() => gutterMm(-10)).toThrow(KdpPageCountOutOfRangeError);
  });

  it('throws typed KdpPageCountOutOfRangeError when pageCount exceeds maxPages', () => {
    expect(() => gutterMm(kdpData.maxPages + 1)).toThrow(KdpPageCountOutOfRangeError);
    expect(() => gutterMm(1000)).toThrow(KdpPageCountOutOfRangeError);
  });

  it('provides page count and range details inside the error', () => {
    try {
      gutterMm(20);
      expect.fail('Should have thrown KdpPageCountOutOfRangeError');
    } catch (err) {
      expect(err).toBeInstanceOf(KdpPageCountOutOfRangeError);
      const typedErr = err as KdpPageCountOutOfRangeError;
      expect(typedErr.pageCount).toBe(20);
      expect(typedErr.minPages).toBe(24);
      expect(typedErr.maxPages).toBe(828);
    }
  });
});
