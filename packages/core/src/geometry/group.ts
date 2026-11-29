import { Element, GroupElement } from '../schema';
import { getSelectionBounds } from './bounds';

/**
 * Creates a GroupElement from a list of elements.
 * Coordinates of children are converted to be relative to the group's top-left.
 * The group's bounds are calculated as the AABB of all children.
 */
export function createGroup(elements: Element[], id: string): GroupElement {
  const bounds = getSelectionBounds(elements);
  if (!bounds) {
    throw new Error('Cannot group empty selection');
  }

  const children: Element[] = elements.map((el: Element) => ({
    ...el,
    x: el.x - bounds.x,
    y: el.y - bounds.y,
  }));

  return {
    id,
    type: 'group',
    x: bounds.x,
    y: bounds.y,
    w: bounds.w,
    h: bounds.h,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    children,
  };
}

/**
 * Ungroups a GroupElement, returning children with absolute coordinates.
 * Rotation of the group is absorbed into children:
 * 1. Child's rotation = child.rotation + group.rotation
 * 2. Child's center point is rotated around group center.
 */
export function ungroup(group: GroupElement): Element[] {
  const groupRotation = group.rotation || 0;
  const groupCx = group.x + group.w / 2;
  const groupCy = group.y + group.h / 2;

  if (groupRotation === 0) {
    return group.children.map((child: Element) => ({
      ...child,
      x: group.x + child.x,
      y: group.y + child.y,
    }));
  }

  const rad = (groupRotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  return group.children.map((child: Element) => {
    // Child's center in group-relative coordinates
    const localCx = child.x + child.w / 2;
    const localCy = child.y + child.h / 2;

    // Child's center in world coordinates (before group rotation)
    const worldCxBeforeRotation = group.x + localCx;
    const worldCyBeforeRotation = group.y + localCy;

    // Rotate center around group center
    const dx = worldCxBeforeRotation - groupCx;
    const dy = worldCyBeforeRotation - groupCy;

    const rotatedCx = dx * cos - dy * sin + groupCx;
    const rotatedCy = dx * sin + dy * cos + groupCy;

    // New top-left based on rotated center
    return {
      ...child,
      x: rotatedCx - child.w / 2,
      y: rotatedCy - child.h / 2,
      rotation: (child.rotation + groupRotation) % 360,
    };
  });
}
