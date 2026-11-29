import { getElementBounds, getSelectionBounds, PositionedBox } from './bounds';
import { RectMm } from './types';

export type AlignDirection = 'left' | 'center-x' | 'right' | 'top' | 'center-y' | 'bottom';
export type DistributeAxis = 'horizontal' | 'vertical';
export type AlignTarget = 'safe-margin' | 'page' | 'selection';

export interface AlignableBox extends PositionedBox {
  id: string;
  locked?: boolean;
}

export interface AlignDelta {
  id: string;
  dx: number;
  dy: number;
}

function normalizeDelta(value: number): number {
  if (Math.abs(value) < 1e-6) return 0;
  const rounded = Number(value.toFixed(4));
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Resolves the alignment target rectangle in mm.
 * - For 1 element (or empty): defaults to safe-margin, toggleable to page trim.
 * - For 2+ elements: defaults to unified selection bounds, toggleable to safe-margin or page trim.
 */
export function resolveAlignReferenceRect(
  elements: AlignableBox[],
  pageRect: RectMm,
  safeMarginRect: RectMm,
  target?: AlignTarget
): RectMm {
  if (elements.length <= 1) {
    return target === 'page' ? pageRect : safeMarginRect;
  }

  if (target === 'page') return pageRect;
  if (target === 'safe-margin') return safeMarginRect;

  return getSelectionBounds(elements) || safeMarginRect;
}

/**
 * Computes per-element deltas (in mm) to align each unlocked element's world AABB
 * against `referenceRect` along the requested direction.
 */
export function computeAlignDeltas(
  elements: AlignableBox[],
  direction: AlignDirection,
  referenceRect: RectMm
): AlignDelta[] {
  const refCenterX = referenceRect.x + referenceRect.w / 2;
  const refRight = referenceRect.x + referenceRect.w;
  const refCenterY = referenceRect.y + referenceRect.h / 2;
  const refBottom = referenceRect.y + referenceRect.h;

  const deltas: AlignDelta[] = [];

  for (const el of elements) {
    if (el.locked) continue;
    const bounds = getElementBounds(el);

    let dx = 0;
    let dy = 0;

    switch (direction) {
      case 'left':
        dx = referenceRect.x - bounds.x;
        break;
      case 'center-x':
        dx = refCenterX - (bounds.x + bounds.w / 2);
        break;
      case 'right':
        dx = refRight - (bounds.x + bounds.w);
        break;
      case 'top':
        dy = referenceRect.y - bounds.y;
        break;
      case 'center-y':
        dy = refCenterY - (bounds.y + bounds.h / 2);
        break;
      case 'bottom':
        dy = refBottom - (bounds.y + bounds.h);
        break;
    }

    const normDx = normalizeDelta(dx);
    const normDy = normalizeDelta(dy);
    if (normDx !== 0 || normDy !== 0) {
      deltas.push({ id: el.id, dx: normDx, dy: normDy });
    }
  }

  return deltas;
}

/**
 * Computes per-element deltas (in mm) to distribute 3 or more unlocked elements
 * with equal spacing (equal gap) between their world AABBs along the given axis.
 */
export function computeDistributeDeltas(
  elements: AlignableBox[],
  axis: DistributeAxis
): AlignDelta[] {
  const unlocked = elements.filter((el) => !el.locked);
  if (unlocked.length < 3) return [];

  const items = unlocked.map((el) => {
    const bounds = getElementBounds(el);
    const start = axis === 'horizontal' ? bounds.x : bounds.y;
    const size = axis === 'horizontal' ? bounds.w : bounds.h;
    return {
      id: el.id,
      start,
      size,
      center: start + size / 2,
    };
  });

  items.sort((a, b) => a.center - b.center || a.start - b.start);

  const first = items[0];
  const last = items[items.length - 1];
  const totalSpan = last.start + last.size - first.start;
  const totalOccupied = items.reduce((sum, item) => sum + item.size, 0);
  const gap = (totalSpan - totalOccupied) / (items.length - 1);

  const deltas: AlignDelta[] = [];
  let cursor = first.start + first.size + gap;

  for (let i = 1; i < items.length - 1; i++) {
    const item = items[i];
    const delta = normalizeDelta(cursor - item.start);
    if (delta !== 0) {
      deltas.push({
        id: item.id,
        dx: axis === 'horizontal' ? delta : 0,
        dy: axis === 'vertical' ? delta : 0,
      });
    }
    cursor += item.size + gap;
  }

  return deltas;
}
