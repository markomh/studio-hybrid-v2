import { describe, it, expect } from 'vitest';
import {
  layoutBorder,
  PageBorder,
  BORDER_SIMPLE_STROKE_MM,
  BORDER_DOUBLE_OUTER_STROKE_MM,
  BORDER_DOUBLE_INNER_STROKE_MM,
  BORDER_ROUNDED_RADIUS_MM,
  BORDER_DOTS_DASHARRAY,
  RectPrimitive,
} from '../src/layout/border';
import { createDocument, layout } from '../src';

describe('Border Layout (F3-B6, I-1, I-6)', () => {
  const pageWidthMm = 215.9; // Letter
  const pageHeightMm = 279.4;
  const margins = {
    topMm: 12.7,
    bottomMm: 12.7,
    leftMm: 12.7,
    rightMm: 12.7,
  };

  it('none style returns empty array of primitives', () => {
    const primitives = layoutBorder('none', pageWidthMm, pageHeightMm, margins);
    expect(primitives).toEqual([]);
  });

  for (const style of ['simple', 'double', 'rounded', 'dots'] as PageBorder[]) {
    it(`style "${style}" produces primitives strictly within margins and inside trim bounds`, () => {
      const primitives = layoutBorder(style, pageWidthMm, pageHeightMm, margins);
      expect(primitives.length).toBeGreaterThan(0);

      for (const p of primitives) {
        expect(p.kind).toBe('rect');
        const rect = p as RectPrimitive;

        // Must be inside page trim bounds [0, pageWidthMm] x [0, pageHeightMm]
        expect(rect.x).toBeGreaterThanOrEqual(0);
        expect(rect.y).toBeGreaterThanOrEqual(0);
        expect(rect.x + rect.width).toBeLessThanOrEqual(pageWidthMm);
        expect(rect.y + rect.height).toBeLessThanOrEqual(pageHeightMm);

        // Must be inside margins (accounting for BORDER_INSET_MM)
        expect(rect.x).toBeGreaterThanOrEqual(margins.leftMm);
        expect(rect.y).toBeGreaterThanOrEqual(margins.topMm);
        expect(rect.x + rect.width).toBeLessThanOrEqual(pageWidthMm - margins.rightMm);
        expect(rect.y + rect.height).toBeLessThanOrEqual(pageHeightMm - margins.bottomMm);
      }
    });

    it(`style "${style}" is 100% deterministic on repeated invocations`, () => {
      const run1 = layoutBorder(style, pageWidthMm, pageHeightMm, margins);
      const run2 = layoutBorder(style, pageWidthMm, pageHeightMm, margins);
      expect(run1).toEqual(run2);
    });
  }

  it('double style produces two concentric rect primitives with proper stroke widths', () => {
    const primitives = layoutBorder('double', pageWidthMm, pageHeightMm, margins) as RectPrimitive[];
    expect(primitives.length).toBe(2);
    expect(primitives[0].strokeWidth).toBe(BORDER_DOUBLE_OUTER_STROKE_MM);
    expect(primitives[1].strokeWidth).toBe(BORDER_DOUBLE_INNER_STROKE_MM);
    // Inner rect is inside outer rect
    expect(primitives[1].x).toBeGreaterThan(primitives[0].x);
    expect(primitives[1].y).toBeGreaterThan(primitives[0].y);
    expect(primitives[1].x + primitives[1].width).toBeLessThan(primitives[0].x + primitives[0].width);
    expect(primitives[1].y + primitives[1].height).toBeLessThan(primitives[0].y + primitives[0].height);
  });

  it('rounded style contains rx and ry radius', () => {
    const primitives = layoutBorder('rounded', pageWidthMm, pageHeightMm, margins) as RectPrimitive[];
    expect(primitives.length).toBe(1);
    expect(primitives[0].rx).toBe(BORDER_ROUNDED_RADIUS_MM);
    expect(primitives[0].ry).toBe(BORDER_ROUNDED_RADIUS_MM);
  });

  it('dots style contains strokeDasharray', () => {
    const primitives = layoutBorder('dots', pageWidthMm, pageHeightMm, margins) as RectPrimitive[];
    expect(primitives.length).toBe(1);
    expect(primitives[0].strokeDasharray).toBe(BORDER_DOTS_DASHARRAY);
  });

  it('integrates seamlessly into core layout() when document page has border', () => {
    const doc = createDocument('letter');
    doc.pages[0].border = 'simple';

    const result = layout(doc, doc.pages[0].id);
    const borderPrimitives = result.primitives.filter(
      (p) => !p.elementId && p.kind === 'rect' && p.stroke === '#000000'
    );
    expect(borderPrimitives.length).toBe(1);
    const borderRect = borderPrimitives[0] as RectPrimitive;
    expect(borderRect.strokeWidth).toBe(BORDER_SIMPLE_STROKE_MM);
  });
});
