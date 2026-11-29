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

describe('F4-7 Batch Mixed', () => {
  it('urutan jenis bergilir sesuai indeks (maze → wordsearch → sudoku)', () => {
    const plan = planBatch({
      kind: 'mixed',
      count: 6,
      curve: 'easy',
      baseSeed: 123,
    }, mockMeta);

    const kinds = plan.map(p => (p.elements.find(e => e.type === 'puzzle') as PuzzleElement).params?.kind);
    
    expect(kinds[0]).toBe('maze');
    expect(kinds[1]).toBe('wordsearch');
    expect(kinds[2]).toBe('sudoku');
    expect(kinds[3]).toBe('maze');
    expect(kinds[4]).toBe('wordsearch');
    expect(kinds[5]).toBe('sudoku');
  });

  it('deterministik walau mixed', () => {
    const plan1 = planBatch({ kind: 'mixed', count: 10, curve: 'progressive', baseSeed: 123 }, mockMeta);
    const plan2 = planBatch({ kind: 'mixed', count: 10, curve: 'progressive', baseSeed: 123 }, mockMeta);
    expect(plan1).toEqual(plan2);
  });
});
