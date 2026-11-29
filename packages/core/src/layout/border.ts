import { LayoutPrimitive, RectPrimitive } from './index';

export type PageBorder = 'none' | 'simple' | 'double' | 'rounded' | 'dots';

/**
 * Border layout constants in millimeters (mm).
 * Invariant I-1: All document geometries are strictly in millimeters.
 *
 * Rules:
 * - Bingkai digambar di dalam margin (never enters bleed, never exceeds trim bounds).
 * - BORDER_INSET_MM determines how far inside the page margins the outer border is drawn.
 * - All stroke widths and spacing are deterministic and constant.
 */
export const BORDER_INSET_MM = 1.0;
export const BORDER_SIMPLE_STROKE_MM = 0.5;
export const BORDER_DOUBLE_OUTER_STROKE_MM = 0.6;
export const BORDER_DOUBLE_INNER_STROKE_MM = 0.3;
export const BORDER_DOUBLE_GAP_MM = 1.2;
export const BORDER_ROUNDED_RADIUS_MM = 4.0;
export const BORDER_ROUNDED_STROKE_MM = 0.5;
export const BORDER_DOTS_STROKE_MM = 0.75;
export const BORDER_DOTS_DASHARRAY = '1.5 2';
export const BORDER_COLOR = '#000000';

export interface BorderMargins {
  topMm: number;
  bottomMm: number;
  leftMm: number;
  rightMm: number;
}

/**
 * Pure layout calculation for page borders.
 * Produces LayoutPrimitive objects that are shared identically across SVG Canvas and PDF renderer (Invariant I-6).
 */
export function layoutBorder(
  style: PageBorder | undefined,
  pageWidthMm: number,
  pageHeightMm: number,
  margins: BorderMargins
): LayoutPrimitive[] {
  if (!style || style === 'none') {
    return [];
  }

  // Calculate safe box strictly within page margins + inset
  const x = Number((margins.leftMm + BORDER_INSET_MM).toFixed(4));
  const y = Number((margins.topMm + BORDER_INSET_MM).toFixed(4));
  const w = Number((pageWidthMm - margins.leftMm - margins.rightMm - 2 * BORDER_INSET_MM).toFixed(4));
  const h = Number((pageHeightMm - margins.topMm - margins.bottomMm - 2 * BORDER_INSET_MM).toFixed(4));

  if (w <= 0 || h <= 0) {
    return [];
  }

  switch (style) {
    case 'simple':
      return [
        {
          kind: 'rect',
          x,
          y,
          width: w,
          height: h,
          stroke: BORDER_COLOR,
          strokeWidth: BORDER_SIMPLE_STROKE_MM,
          fill: 'none',
        },
      ];

    case 'double': {
      const outer: RectPrimitive = {
        kind: 'rect',
        x,
        y,
        width: w,
        height: h,
        stroke: BORDER_COLOR,
        strokeWidth: BORDER_DOUBLE_OUTER_STROKE_MM,
        fill: 'none',
      };

      const innerX = Number((x + BORDER_DOUBLE_GAP_MM).toFixed(4));
      const innerY = Number((y + BORDER_DOUBLE_GAP_MM).toFixed(4));
      const innerW = Number((w - 2 * BORDER_DOUBLE_GAP_MM).toFixed(4));
      const innerH = Number((h - 2 * BORDER_DOUBLE_GAP_MM).toFixed(4));

      if (innerW <= 0 || innerH <= 0) {
        return [outer];
      }

      const inner: RectPrimitive = {
        kind: 'rect',
        x: innerX,
        y: innerY,
        width: innerW,
        height: innerH,
        stroke: BORDER_COLOR,
        strokeWidth: BORDER_DOUBLE_INNER_STROKE_MM,
        fill: 'none',
      };

      return [outer, inner];
    }

    case 'rounded':
      return [
        {
          kind: 'rect',
          x,
          y,
          width: w,
          height: h,
          rx: BORDER_ROUNDED_RADIUS_MM,
          ry: BORDER_ROUNDED_RADIUS_MM,
          stroke: BORDER_COLOR,
          strokeWidth: BORDER_ROUNDED_STROKE_MM,
          fill: 'none',
        },
      ];

    case 'dots':
      return [
        {
          kind: 'rect',
          x,
          y,
          width: w,
          height: h,
          stroke: BORDER_COLOR,
          strokeWidth: BORDER_DOTS_STROKE_MM,
          strokeDasharray: BORDER_DOTS_DASHARRAY,
          fill: 'none',
        },
      ];

    default:
      return [];
  }
}
