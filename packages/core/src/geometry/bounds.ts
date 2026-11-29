import { PointMm, RectMm } from './types';

export interface PositionedBox {
  x: number;
  y: number;
  w: number;
  h: number;
  rotation?: number;
}

/**
 * Calculates the 4 corner points of a box in world coordinates,
 * taking into account rotation around its center (x + w/2, y + h/2).
 * Returns [top-left, top-right, bottom-right, bottom-left].
 */
export function getElementCorners(element: PositionedBox): PointMm[] {
  const { x, y, w, h } = element;
  const rotation = element.rotation || 0;
  const cx = x + w / 2;
  const cy = y + h / 2;

  const localCorners: PointMm[] = [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ];

  if (!rotation) {
    return localCorners;
  }

  const rad = (rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  return localCorners.map((p) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    return {
      x: dx * cos - dy * sin + cx,
      y: dx * sin + dy * cos + cy,
    };
  });
}

/**
 * Returns the axis-aligned bounding box (AABB) of an element in mm.
 */
export function getElementBounds(element: PositionedBox): RectMm {
  const corners = getElementCorners(element);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const c of corners) {
    if (c.x < minX) minX = c.x;
    if (c.x > maxX) maxX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.y > maxY) maxY = c.y;
  }

  return {
    x: minX,
    y: minY,
    w: maxX - minX,
    h: maxY - minY,
  };
}

/**
 * Returns the unified axis-aligned bounding box for multiple elements in mm.
 * Returns null if the list is empty.
 */
export function getSelectionBounds(elements: PositionedBox[]): RectMm | null {
  if (elements.length === 0) return null;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const el of elements) {
    const b = getElementBounds(el);
    if (b.x < minX) minX = b.x;
    if (b.x + b.w > maxX) maxX = b.x + b.w;
    if (b.y < minY) minY = b.y;
    if (b.y + b.h > maxY) maxY = b.y + b.h;
  }

  return {
    x: minX,
    y: minY,
    w: maxX - minX,
    h: maxY - minY,
  };
}
