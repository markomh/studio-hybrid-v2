import { describe, expect, it } from 'vitest';
import { createDocument, layout, MIN_CELL_MM, type LayoutPrimitive, type PuzzleElement } from '../src';
import { worksheetDefinition } from '../src/registry/puzzles';
import { generateWorksheet } from '../src/puzzles/worksheet';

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

describe('F5-1e layout worksheet', () => {
  const element: PuzzleElement = {
    id: 'worksheet-layout',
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
      kind: 'worksheet',
      subject: 'math',
      topic: 'addition',
      grade: 2,
      problemCount: 12,
    },
  };

  it('renders one prompt and one answer line per problem', () => {
    const primitives = worksheetDefinition.layout(element, ctx);
    const texts = primitives.filter((primitive) => primitive.kind === 'text');
    const lines = primitives.filter((primitive) => primitive.kind === 'line');
    const params = element.params;
    expect(params?.kind).toBe('worksheet');

    expect(texts).toHaveLength(params?.kind === 'worksheet' ? params.problemCount : 0);
    expect(lines).toHaveLength(params?.kind === 'worksheet' ? params.problemCount : 0);

    const worksheet = generateWorksheet({
      topic: 'addition',
      grade: 2,
      problemCount: 12,
      seed: element.seed!,
    });

    for (let index = 0; index < worksheet.problems.length; index++) {
      expect(texts[index].text).toBe(`${index + 1}. ${worksheet.problems[index].prompt}`);
    }

    const solved = worksheetDefinition.layout({ ...element, showSolution: true }, ctx);
    const solvedTexts = solved.filter((primitive) => primitive.kind === 'text');
    expect(solvedTexts).toHaveLength(24);
  });

  it('keeps primitives in bounds and repeated layouts equal', () => {
    const primitives = worksheetDefinition.layout(element, ctx);
    assertPrimitiveBounds(primitives, element);
    expect(worksheetDefinition.layout(element, ctx)).toEqual(primitives);
  });

  it('warns for small worksheet cells without changing geometry', () => {
    const small = { ...element, w: 20, h: 20 };
    const firstWarnings: string[] = [];
    const first = worksheetDefinition.layout(small, { ...ctx, warnings: firstWarnings });

    const secondWarnings: string[] = [];
    const second = worksheetDefinition.layout(small, { ...ctx, warnings: secondWarnings });

    expect(firstWarnings.some((warning) => warning.includes(`${MIN_CELL_MM}`))).toBe(true);
    expect(secondWarnings.some((warning) => warning.includes(`${MIN_CELL_MM}`))).toBe(true);
    expect(second).toEqual(first);

    const doc = createDocument('a4');
    doc.pages[0].elements = [small];
    const pageLayout = layout(doc, doc.pages[0].id);
    expect(pageLayout.warnings.some((warning) => warning.includes(`${MIN_CELL_MM}`))).toBe(true);
  });
});
