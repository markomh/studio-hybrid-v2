import { describe, it, expect } from 'vitest';
import { shapeDefinition } from '../src/registry/shape';
import { ShapeElement } from '../src/schema';
import { RectPrimitive, EllipsePrimitive, LinePrimitive } from '../src/layout';
import { ElementContext } from '../src/registry/types';

describe('Shape Element Layout (F3-B7)', () => {
  const dummyCtx: ElementContext = {
    pageWidthMm: 200,
    pageHeightMm: 200,
    margins: { topMm: 10, bottomMm: 10, leftMm: 10, rightMm: 10 },
  };

  const elBase = {
    id: 's1',
    type: 'shape' as const,
    x: 10,
    y: 20,
    w: 50,
    h: 30,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    fill: '#ff0000',
    stroke: '#000000',
    strokeWidthMm: 2,
    strokeStyle: 'solid' as const,
    flipH: false,
  };

  it('generates RectPrimitive for shape "rect" with corner radius clamping', () => {
    const el: ShapeElement = { ...elBase, shape: 'rect', cornerRadiusMm: 10 };
    const primitives = shapeDefinition.layout(el, dummyCtx);
    expect(primitives).toHaveLength(1);
    const p = primitives[0] as RectPrimitive;
    expect(p.kind).toBe('rect');
    expect(p.x).toBe(10);
    expect(p.width).toBe(50);
    expect(p.rx).toBe(10); // 10 < 30/2=15
    expect(p.fill).toBe('#ff0000');
  });

  it('clamps corner radius to half of shortest side', () => {
    const el: ShapeElement = { ...elBase, shape: 'rect', cornerRadiusMm: 100 }; // w=50, h=30 -> max 15
    const primitives = shapeDefinition.layout(el, dummyCtx);
    const p = primitives[0] as RectPrimitive;
    expect(p.rx).toBe(15);
  });

  it('generates EllipsePrimitive for shape "ellipse"', () => {
    const el: ShapeElement = { ...elBase, shape: 'ellipse' };
    const primitives = shapeDefinition.layout(el, dummyCtx);
    expect(primitives).toHaveLength(1);
    const p = primitives[0] as EllipsePrimitive;
    expect(p.kind).toBe('ellipse');
    expect(p.cx).toBe(10 + 25);
    expect(p.cy).toBe(20 + 15);
    expect(p.rx).toBe(25);
    expect(p.ry).toBe(15);
  });

  it('generates LinePrimitive for shape "line" from (x,y) to (x+w, y+h)', () => {
    const el: ShapeElement = { ...elBase, shape: 'line' };
    const primitives = shapeDefinition.layout(el, dummyCtx);
    expect(primitives).toHaveLength(1);
    const p = primitives[0] as LinePrimitive;
    expect(p.kind).toBe('line');
    expect(p.x1).toBe(10);
    expect(p.y1).toBe(20);
    expect(p.x2).toBe(60);
    expect(p.y2).toBe(50);
  });

  it('swaps x1 and x2 for line when flipH is true', () => {
    const el: ShapeElement = { ...elBase, shape: 'line', flipH: true };
    const primitives = shapeDefinition.layout(el, dummyCtx);
    const p = primitives[0] as LinePrimitive;
    expect(p.x1).toBe(60);
    expect(p.x2).toBe(10);
  });

  it('applies dashed style and opacity', () => {
    const el: ShapeElement = { ...elBase, shape: 'rect', strokeStyle: 'dashed', opacity: 0.5 };
    const primitives = shapeDefinition.layout(el, dummyCtx);
    const p = primitives[0] as RectPrimitive;
    expect(p.strokeDasharray).toBeDefined();
    expect(p.opacity).toBe(0.5);
  });

  it('is deterministic on repeated calls', () => {
    const el: ShapeElement = { ...elBase, shape: 'rect' };
    const run1 = shapeDefinition.layout(el, dummyCtx);
    const run2 = shapeDefinition.layout(el, dummyCtx);
    expect(run1).toEqual(run2);
  });
});
