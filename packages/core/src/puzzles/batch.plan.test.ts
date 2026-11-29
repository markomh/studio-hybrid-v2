import { describe, it, expect } from 'vitest';
import { planBatch } from './batch';
import { DocumentMeta, PuzzleElement } from '../schema';

const mockMeta: DocumentMeta = {
  name: 'Test Doc',
  trim: { preset: 'letter', widthMm: 215.9, heightMm: 279.4 },
  bleedMm: 0,
  paper: 'white',
  colorMode: 'grayscale',
  margins: { topMm: 12.7, bottomMm: 12.7, insideMm: 19.1, outsideMm: 12.7 },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('F4-7 Batch Plan', () => {
  it('count = 20 progresif → 7 mudah, 8 sedang, 5 sulit', () => {
    const pages = planBatch({
      kind: 'maze',
      count: 20,
      curve: 'progressive',
      baseSeed: 123,
    }, mockMeta);

    expect(pages.length).toBe(20);

    const levels = pages.map(p => {
      const el = p.elements.find(e => e.type === 'puzzle') as PuzzleElement;
      if (el.params?.kind === 'maze') {
        if (el.params.rows === 8) return 'easy';
        if (el.params.rows === 14) return 'medium';
        if (el.params.rows === 20) return 'hard';
      }
      return 'unknown';
    });

    const counts = {
      easy: levels.filter(l => l === 'easy').length,
      medium: levels.filter(l => l === 'medium').length,
      hard: levels.filter(l => l === 'hard').length,
    };

    // 0.35 * 20 = 7
    // 0.75 * 20 = 15 (so 15-7 = 8)
    // 20 - 15 = 5
    expect(counts.easy).toBe(7);
    expect(counts.medium).toBe(8);
    expect(counts.hard).toBe(5);
  });

  it('count = 1 valid', () => {
    const pages = planBatch({
      kind: 'maze',
      count: 1,
      curve: 'easy',
      baseSeed: 123,
    }, mockMeta);
    expect(pages.length).toBe(1);
  });

  it('0 dan 201 ditolak dengan galat', () => {
    expect(() => planBatch({ kind: 'maze', count: 0, curve: 'easy', baseSeed: 123 }, mockMeta)).toThrow();
    expect(() => planBatch({ kind: 'maze', count: 201, curve: 'easy', baseSeed: 123 }, mockMeta)).toThrow();
  });
});
