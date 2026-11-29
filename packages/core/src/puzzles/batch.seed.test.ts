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

describe('F4-7 Batch Seed', () => {
  it('baseSeed sama menghasilkan rencana identik', () => {
    const plan1 = planBatch({
      kind: 'maze',
      count: 10,
      curve: 'progressive',
      baseSeed: 999,
    }, mockMeta);

    const plan2 = planBatch({
      kind: 'maze',
      count: 10,
      curve: 'progressive',
      baseSeed: 999,
    }, mockMeta);

    expect(plan1).toEqual(plan2);
  });

  it('semua seed dalam satu rencana unik', () => {
    const plan = planBatch({
      kind: 'maze',
      count: 50,
      curve: 'progressive',
      baseSeed: 12345,
    }, mockMeta);

    const seeds = plan.map(p => (p.elements.find(e => e.type === 'puzzle') as PuzzleElement).seed);
    const uniqueSeeds = new Set(seeds);
    expect(uniqueSeeds.size).toBe(50);
  });

  it('baseSeed = 0 valid', () => {
    const plan = planBatch({
      kind: 'maze',
      count: 5,
      curve: 'easy',
      baseSeed: 0,
    }, mockMeta);
    expect(plan.length).toBe(5);
    expect((plan[0].elements[0] as PuzzleElement).seed).toBeDefined();
  });
});
