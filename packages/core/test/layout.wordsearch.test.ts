import { describe, expect, it } from 'vitest';
import { createDocument, layout, MIN_CELL_MM, type LayoutPrimitive, type PuzzleElement } from '../src';
import { wordsearchDefinition } from '../src/registry/puzzles';
import { generateWordSearch } from '../src/puzzles/wordsearch';

const ctx = {
  pageWidthMm: 200,
  pageHeightMm: 200,
  margins: { topMm: 10, bottomMm: 10, leftMm: 10, rightMm: 10 },
};

function assertPrimitiveBounds(primitives: LayoutPrimitive[], el: PuzzleElement): void {
  const tolerance = 1e-6;
  const left = el.x - tolerance;
  const right = el.x + el.w + tolerance;
  const top = el.y - tolerance;
  const bottom = el.y + el.h + tolerance;

  for (const primitive of primitives) {
    if (primitive.kind === 'text') {
      expect(primitive.x).toBeGreaterThanOrEqual(left);
      expect(primitive.x).toBeLessThanOrEqual(right);
      expect(primitive.y).toBeGreaterThanOrEqual(top);
      expect(primitive.y).toBeLessThanOrEqual(bottom);
    } else if (primitive.kind === 'line') {
      expect(primitive.x1).toBeGreaterThanOrEqual(left);
      expect(primitive.x1).toBeLessThanOrEqual(right);
      expect(primitive.x2).toBeGreaterThanOrEqual(left);
      expect(primitive.x2).toBeLessThanOrEqual(right);
      expect(primitive.y1).toBeGreaterThanOrEqual(top);
      expect(primitive.y1).toBeLessThanOrEqual(bottom);
      expect(primitive.y2).toBeGreaterThanOrEqual(top);
      expect(primitive.y2).toBeLessThanOrEqual(bottom);
    } else if (primitive.kind === 'rect') {
      expect(primitive.x).toBeGreaterThanOrEqual(left);
      expect(primitive.x + primitive.width).toBeLessThanOrEqual(right);
      expect(primitive.y).toBeGreaterThanOrEqual(top);
      expect(primitive.y + primitive.height).toBeLessThanOrEqual(bottom);
    } else if (primitive.kind === 'ellipse') {
      expect(primitive.cx - primitive.rx).toBeGreaterThanOrEqual(left);
      expect(primitive.cx + primitive.rx).toBeLessThanOrEqual(right);
      expect(primitive.cy - primitive.ry).toBeGreaterThanOrEqual(top);
      expect(primitive.cy + primitive.ry).toBeLessThanOrEqual(bottom);
    } else if (primitive.kind === 'image') {
      expect(primitive.x).toBeGreaterThanOrEqual(left);
      expect(primitive.x + primitive.width).toBeLessThanOrEqual(right);
      expect(primitive.y).toBeGreaterThanOrEqual(top);
      expect(primitive.y + primitive.height).toBeLessThanOrEqual(bottom);
    }
  }
}

describe('F5-1e layout wordsearch', () => {
  const element: PuzzleElement = {
    id: 'wordsearch-layout',
    type: 'puzzle',
    x: 10,
    y: 10,
    w: 100,
    h: 100,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    seed: 12345,
    showSolution: false,
    params: {
      kind: 'wordsearch',
      size: 10,
      words: ['KUCING', 'ANJING'],
      allowDiagonal: true,
      allowReverse: false,
    },
  };

  it('matches every grid letter and adds solution markers', () => {
    const primitives = wordsearchDefinition.layout(element, ctx);
    const texts = primitives.filter((primitive) => primitive.kind === 'text');
    const params = element.params;
    expect(params?.kind).toBe('wordsearch');
    expect(texts).toHaveLength(params?.kind === 'wordsearch' ? params.size ** 2 : 0);

    const generated = generateWordSearch({
      size: 10,
      words: ['KUCING', 'ANJING'],
      allowDiagonal: true,
      allowReverse: false,
      seed: element.seed!,
    });

    let index = 0;
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 10; col++) {
        expect(texts[index].text).toBe(generated.grid[row][col]);
        index++;
      }
    }

    const solved = wordsearchDefinition.layout({ ...element, showSolution: true }, ctx);
    const solvedTexts = solved.filter((primitive) => primitive.kind === 'text');
    const solutionLines = solved.filter((primitive) => primitive.kind === 'line');
    expect(solvedTexts).toHaveLength(100);
    expect(solutionLines).toHaveLength(generated.placements.length);
  });

  it('keeps primitives in bounds and repeated layouts equal', () => {
    const primitives = wordsearchDefinition.layout(element, ctx);
    assertPrimitiveBounds(primitives, element);
    expect(wordsearchDefinition.layout(element, ctx)).toEqual(primitives);
  });

  it('warns for small cells without changing geometry', () => {
    const small = { ...element, w: 30, h: 30 };
    const normalWarnings: string[] = [];
    const first = wordsearchDefinition.layout(small, { ...ctx, warnings: normalWarnings });

    const secondWarnings: string[] = [];
    const second = wordsearchDefinition.layout(small, { ...ctx, warnings: secondWarnings });

    expect(normalWarnings.some((warning) => warning.includes(`${MIN_CELL_MM}`))).toBe(true);
    expect(secondWarnings.some((warning) => warning.includes(`${MIN_CELL_MM}`))).toBe(true);
    expect(second).toEqual(first);

    const doc = createDocument('a4');
    doc.pages[0].elements = [small];
    const pageLayout = layout(doc, doc.pages[0].id);
    expect(pageLayout.warnings.some((warning) => warning.includes(`${MIN_CELL_MM}`))).toBe(true);
  });
});
