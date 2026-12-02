import { describe, expect, it } from 'vitest';
import { createDocument, layout, MIN_CELL_MM, type LayoutPrimitive, type PuzzleElement } from '../src';
import { sudokuDefinition } from '../src/registry/puzzles';
import { generateSudoku } from '../src/puzzles/sudoku';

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

describe('F5-1e layout sudoku', () => {
  const element: PuzzleElement = {
    id: 'sudoku-layout',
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
      kind: 'sudoku',
      difficulty: 'medium',
    },
  };

  it('renders exactly four heavy lines on each axis and the actual clue count', () => {
    const primitives = sudokuDefinition.layout(element, ctx);
    const lines = primitives.filter((primitive) => primitive.kind === 'line');
    const texts = primitives.filter((primitive) => primitive.kind === 'text');

    const heavyHorizontal = lines.filter((line) =>
      line.strokeWidth >= 1 && Math.abs(line.y1 - line.y2) < 1e-6
    );
    const heavyVertical = lines.filter((line) =>
      line.strokeWidth >= 1 && Math.abs(line.x1 - line.x2) < 1e-6
    );

    expect(heavyHorizontal).toHaveLength(4);
    expect(heavyVertical).toHaveLength(4);

    const generated = generateSudoku({ difficulty: 'medium', seed: element.seed! });
    expect(texts).toHaveLength(generated.actualClues);

    const solved = sudokuDefinition.layout({ ...element, showSolution: true }, ctx);
    const solvedTexts = solved.filter((primitive) => primitive.kind === 'text');
    expect(solvedTexts).toHaveLength(81);
  });

  it('keeps primitives in bounds and repeated layouts equal', () => {
    const primitives = sudokuDefinition.layout(element, ctx);
    assertPrimitiveBounds(primitives, element);
    expect(sudokuDefinition.layout(element, ctx)).toEqual(primitives);
  });

  it('warns for small cells without changing geometry', () => {
    const small = { ...element, w: 25, h: 25 };
    const firstWarnings: string[] = [];
    const first = sudokuDefinition.layout(small, { ...ctx, warnings: firstWarnings });

    const secondWarnings: string[] = [];
    const second = sudokuDefinition.layout(small, { ...ctx, warnings: secondWarnings });

    expect(firstWarnings.some((warning) => warning.includes(`${MIN_CELL_MM}`))).toBe(true);
    expect(secondWarnings.some((warning) => warning.includes(`${MIN_CELL_MM}`))).toBe(true);
    expect(second).toEqual(first);

    const doc = createDocument('a4');
    doc.pages[0].elements = [small];
    const pageLayout = layout(doc, doc.pages[0].id);
    expect(pageLayout.warnings.some((warning) => warning.includes(`${MIN_CELL_MM}`))).toBe(true);
  });
});
