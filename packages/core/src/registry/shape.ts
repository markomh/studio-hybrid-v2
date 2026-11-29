import { ShapeElement } from '../schema';
import { ElementDefinition, ElementContext, Capabilities } from './types';
import { RectPrimitive, EllipsePrimitive, LinePrimitive } from '../layout';
import { newId } from '../ids';

export const SHAPE_CAPABILITIES: Capabilities = {
  rotate: true,
  flipH: true,
  opacity: true,
  typography: false,
  fill: true,
  stroke: true,
  engine: null,
  solutionKey: false,
};

export function createDefaultShape(type: 'rect' | 'ellipse' | 'line', ctx: ElementContext): ShapeElement {
  const availW = Math.max(30, ctx.pageWidthMm - ctx.margins.leftMm - ctx.margins.rightMm);
  const availH = Math.max(30, ctx.pageHeightMm - ctx.margins.topMm - ctx.margins.bottomMm);
  const size = Math.min(50, availW, availH);

  return {
    id: newId(),
    type: 'shape',
    shape: type,
    x: ctx.margins.leftMm,
    y: ctx.margins.topMm,
    w: type === 'line' ? Math.min(60, availW) : size,
    h: type === 'line' ? Math.min(20, availH) : size,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    fill: type === 'line' ? null : '#e2e8f0',
    stroke: '#000000',
    strokeWidthMm: 1,
    strokeStyle: 'solid',
    cornerRadiusMm: type === 'rect' ? 0 : undefined,
    flipH: false,
  };
}

export const shapeDefinition: ElementDefinition<ShapeElement> = {
  type: 'shape',
  labelKey: 'elements.shape',
  capabilities: SHAPE_CAPABILITIES,
  propertySchema: [
    {
      key: 'shape',
      labelKey: 'shape.type',
      kind: 'select',
      group: 'basic',
      options: [
        { value: 'rect', labelKey: 'shape.rect' },
        { value: 'ellipse', labelKey: 'shape.ellipse' },
        { value: 'line', labelKey: 'shape.line' },
      ],
      quick: 1,
    },
    {
      key: 'fill',
      labelKey: 'shape.fill',
      kind: 'color',
      group: 'basic',
      quick: 2,
    },
    {
      key: 'stroke',
      labelKey: 'shape.stroke',
      kind: 'color',
      group: 'basic',
      quick: 3,
    },
    {
      key: 'strokeWidthMm',
      labelKey: 'shape.strokeWidth',
      kind: 'number',
      group: 'basic',
      unit: 'mm',
      min: 0.1,
      max: 5,
      step: 0.1,
      quick: 4,
    },
    {
      key: 'strokeStyle',
      labelKey: 'shape.strokeStyle',
      kind: 'select',
      group: 'basic',
      options: [
        { value: 'solid', labelKey: 'shape.solid' },
        { value: 'dashed', labelKey: 'shape.dashed' },
      ],
    },
    {
      key: 'cornerRadiusMm',
      labelKey: 'shape.cornerRadius',
      kind: 'number',
      group: 'basic',
      unit: 'mm',
      min: 0,
      step: 0.5,
      validate: (val, el) => {
        const shapeEl = el as ShapeElement;
        if (shapeEl.shape !== 'rect') return null;
        const maxRadius = Math.min(shapeEl.w, shapeEl.h) / 2;
        if (typeof val === 'number' && val > maxRadius) {
          return `Radius sudut tidak boleh melebihi setengah sisi terpendek (${maxRadius.toFixed(1)} mm).`;
        }
        return null;
      },
    },
  ],
  palette: [
    {
      id: 'shape-rect',
      category: 'shapes',
      labelKey: 'shape.rect',
      descriptionKey: 'shape.rectDesc',
      icon: 'Square',
      keywords: ['kotak', 'persegi', 'box', 'rect'],
      create: (ctx) => createDefaultShape('rect', ctx),
    },
    {
      id: 'shape-ellipse',
      category: 'shapes',
      labelKey: 'shape.ellipse',
      descriptionKey: 'shape.ellipseDesc',
      icon: 'Circle',
      keywords: ['lingkaran', 'elips', 'oval', 'circle'],
      create: (ctx) => createDefaultShape('ellipse', ctx),
    },
    {
      id: 'shape-line',
      category: 'shapes',
      labelKey: 'shape.line',
      descriptionKey: 'shape.lineDesc',
      icon: 'Minus',
      keywords: ['garis', 'line'],
      create: (ctx) => createDefaultShape('line', ctx),
    },
  ],
  createDefault: (ctx) => createDefaultShape('rect', ctx),
  layout(el) {
    const common = {
      elementId: el.id,
      opacity: el.opacity,
      rotation: el.rotation,
      rotationCenter: { x: el.x + el.w / 2, y: el.y + el.h / 2 },
    };

    const strokeDasharray = el.strokeStyle === 'dashed' ? '4 2' : undefined;

    if (el.shape === 'rect' || !el.shape) {
      const radius = Math.min(el.cornerRadiusMm || 0, Math.min(el.w, el.h) / 2);
      return [
        {
          kind: 'rect',
          ...common,
          x: el.x,
          y: el.y,
          width: el.w,
          height: el.h,
          fill: el.fill || 'none',
          stroke: el.stroke || 'none',
          strokeWidth: el.strokeWidthMm,
          strokeDasharray,
          rx: radius,
          ry: radius,
        } as RectPrimitive,
      ];
    }

    if (el.shape === 'ellipse') {
      return [
        {
          kind: 'ellipse',
          ...common,
          cx: el.x + el.w / 2,
          cy: el.y + el.h / 2,
          rx: el.w / 2,
          ry: el.h / 2,
          fill: el.fill || 'none',
          stroke: el.stroke || 'none',
          strokeWidth: el.strokeWidthMm,
          strokeDasharray,
        } as EllipsePrimitive,
      ];
    }

    if (el.shape === 'line') {
      let x1 = el.x;
      let x2 = el.x + el.w;
      if (el.flipH) {
        [x1, x2] = [x2, x1];
      }
      return [
        {
          kind: 'line',
          ...common,
          x1,
          y1: el.y,
          x2,
          y2: el.y + el.h,
          stroke: el.stroke || '#000000',
          strokeWidth: el.strokeWidthMm,
          strokeDasharray,
        } as LinePrimitive,
      ];
    }

    return [];
  },
};
