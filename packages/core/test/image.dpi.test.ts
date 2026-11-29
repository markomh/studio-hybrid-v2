import { describe, it, expect } from 'vitest';
import { calculateEffectiveDpi } from '../src/image';

describe('calculateEffectiveDpi (F3-B7)', () => {
  it('calculates DPI correctly for various sizes', () => {
    // 1200 px pada 50.8 mm (2 inci) = 600 dpi
    expect(calculateEffectiveDpi(1200, 50.8)).toBe(600);
    
    // 300 px pada 50.8 mm = 150 dpi
    expect(calculateEffectiveDpi(300, 50.8)).toBe(150);
    
    // 3000 px pada 254 mm (10 inci) = 300 dpi
    expect(calculateEffectiveDpi(3000, 254)).toBe(300);
  });

  it('handles edge cases', () => {
    expect(calculateEffectiveDpi(0, 50.8)).toBe(0);
    expect(calculateEffectiveDpi(1200, 0)).toBe(0);
    expect(calculateEffectiveDpi(1200, -10)).toBe(0);
  });
});
