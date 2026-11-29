import { Element, Page } from '../schema';
import { PointMm } from './types';

/**
 * Checks if a 2D point (in mm) lies inside the given element,
 * accurately accounting for rotation around the element's center.
 */
export function isPointInElement(element: Element, point: PointMm): boolean {
  if (element.w <= 0 || element.h <= 0) return false;

  const { x, y, w, h } = element;
  const rotation = element.rotation || 0;

  if (!rotation) {
    return point.x >= x && point.x <= x + w && point.y >= y && point.y <= y + h;
  }

  const cx = x + w / 2;
  const cy = y + h / 2;

  // Invert rotation by -theta to bring the point into element's local unrotated coordinates
  const rad = (-rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const dx = point.x - cx;
  const dy = point.y - cy;

  const localX = dx * cos - dy * sin + cx;
  const localY = dx * sin + dy * cos + cy;

  return localX >= x && localX <= x + w && localY >= y && localY <= y + h;
}

/**
 * Returns the topmost element at the given point (in mm) based on z-order
 * (last element in array is top).
 * Skips hidden elements.
 * Returns undefined if no element is hit.
 */
export function hitTest(page: Page, point: PointMm): Element | undefined {
  for (let i = page.elements.length - 1; i >= 0; i--) {
    const el = page.elements[i];
    if (el.hidden) continue;
    if (isPointInElement(el, point)) {
      return el;
    }
  }
  return undefined;
}
