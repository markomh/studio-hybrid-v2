import { describe, expect, it } from 'vitest';
import { createDocument, migrate, PuzzleParamsSchema } from '../src';
import { getDefinition } from '../src/registry';

const ctx = {
  pageWidthMm: 215.9,
  pageHeightMm: 279.4,
  margins: { topMm: 12.7, bottomMm: 12.7, leftMm: 12.7, rightMm: 12.7 },
};

describe('F5-1c puzzle seed', () => {
  it('createDefault keeps seed only on the puzzle element', () => {
    for (const kind of ['maze', 'wordsearch', 'sudoku', 'worksheet'] as const) {
      const element = getDefinition(kind)?.createDefault(ctx);
      expect(element).toBeDefined();
      const json = JSON.stringify(element);
      expect(json.match(/"seed"/g)?.length).toBe(1);
      expect(JSON.stringify((element as { params?: unknown }).params)).not.toContain('"seed"');
    }
  });

  it('normalizes params.seed and removes legacy fields idempotently', () => {
    const doc = createDocument('letter');
    doc.pages[0].elements.push({
      id: 'puzzle-old',
      type: 'puzzle',
      x: 10,
      y: 10,
      w: 100,
      h: 100,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      showSolution: false,
      params: { kind: 'wordsearch', size: 12, words: ['TEST'], allowDiagonal: true, allowReverse: false, seed: 1234 },
      seed: undefined,
    } as unknown);

    const normalized = migrate(doc);
    const puzzle = normalized.pages[0].elements.find((element) => element.id === 'puzzle-old') as { seed?: number; params?: Record<string, unknown> };
    expect(puzzle.seed).toBe(1234);
    expect(puzzle.params).not.toHaveProperty('seed');

    const twice = migrate(normalized);
    expect(twice).toEqual(normalized);
  });

  it('rejects seed inside puzzle params', () => {
    expect(() => PuzzleParamsSchema.parse({ kind: 'maze', rows: 20, cols: 20, algorithm: 'prim', wallThicknessMm: 0.5, wallColor: '#000', solutionColor: '#00f', seed: 42 })).toThrow();
  });
});
