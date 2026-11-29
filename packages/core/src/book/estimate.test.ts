import { describe, it, expect } from 'vitest';
import { printCostEstimateUsd, royaltyEstimateUsd } from './estimate';

describe('F4-8 KDP Estimate', () => {
  it('calculates print cost for 100 pages', () => {
    // 1.00 + 100 * 0.012 = 2.20
    expect(printCostEstimateUsd(100)).toBeCloseTo(2.20);
  });

  it('calculates royalty for price 7.99 and cost 2.20', () => {
    // 7.99 * 0.6 - 2.20 = 2.594
    expect(royaltyEstimateUsd(7.99, 2.20)).toBeCloseTo(2.594);
  });

  it('clamps negative royalty to 0', () => {
    expect(royaltyEstimateUsd(5.00, 4.00)).toBe(0); // 3 - 4 = -1 -> 0
  });

  it('returns NaN for page count out of range', () => {
    expect(printCostEstimateUsd(10)).toBe(NaN); // min 24
    expect(printCostEstimateUsd(900)).toBe(NaN); // max 828
  });
});
