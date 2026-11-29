import { Element, Page } from '../schema';
import { PointMm, RectMm } from './types';
import { getElementCorners } from './bounds';

/**
 * Tests whether an axis-aligned rectangle (marquee) and a convex polygon
 * (rotated box corners) intersect using the Separating Axis Theorem (SAT).
 */
export function polygonsIntersect(polyA: PointMm[], polyB: PointMm[]): boolean {
  // Collect unique edge normals from both polygons
  const edges: PointMm[] = [];

  for (let i = 0; i < polyA.length; i++) {
    const p1 = polyA[i];
    const p2 = polyA[(i + 1) % polyA.length];
    const edge = { x: p2.x - p1.x, y: p2.y - p1.y };
    // Normal: (-dy, dx)
    edges.push({ x: -edge.y, y: edge.x });
  }

  for (let i = 0; i < polyB.length; i++) {
    const p1 = polyB[i];
    const p2 = polyB[(i + 1) % polyB.length];
    const edge = { x: p2.x - p1.x, y: p2.y - p1.y };
    edges.push({ x: -edge.y, y: edge.x });
  }

  for (const axis of edges) {
    // Skip near-zero axes
    const lenSq = axis.x * axis.x + axis.y * axis.y;
    if (lenSq < 1e-9) continue;

    // Project polyA
    let minA = Infinity;
    let maxA = -Infinity;
    for (const p of polyA) {
      const dot = p.x * axis.x + p.y * axis.y;
      if (dot < minA) minA = dot;
      if (dot > maxA) maxA = dot;
    }

    // Project polyB
    let minB = Infinity;
    let maxB = -Infinity;
    for (const p of polyB) {
      const dot = p.x * axis.x + p.y * axis.y;
      if (dot < minB) minB = dot;
      if (dot > maxB) maxB = dot;
    }

    // Check overlap with small tolerance for floating point errors
    const eps = 1e-6;
    if (maxA < minB - eps || maxB < minA - eps) {
      return false; // Separating axis found
    }
  }

  return true;
}

/**
 * Selects all elements in the page that intersect with the given marquee rectangle in mm.
 * - Skips elements with hidden: true.
 * - INCLUDES locked elements (locked: true).
 */
export function marqueeSelect(page: Page, rect: RectMm): Element[] {
  const minX = Math.min(rect.x, rect.x + rect.w);
  const maxX = Math.max(rect.x, rect.x + rect.w);
  const minY = Math.min(rect.y, rect.y + rect.h);
  const maxY = Math.max(rect.y, rect.y + rect.h);

  const marqueeCorners: PointMm[] = [
    { x: minX, y: minY },
    { x: maxX, y: minY },
    { x: maxX, y: maxY },
    { x: minX, y: maxY },
  ];

  const results: Element[] = [];

  for (const element of page.elements) {
    if (element.hidden) continue;

    const elementCorners = getElementCorners(element);
    if (polygonsIntersect(marqueeCorners, elementCorners)) {
      results.push(element);
    }
  }

  return results;
}
