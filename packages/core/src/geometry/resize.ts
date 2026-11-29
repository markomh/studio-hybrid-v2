import { PointMm } from './types';

export type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export interface BoxMm {
  x: number;
  y: number;
  w: number;
  h: number;
  rotation?: number;
}

export interface ResizeOptions {
  preserveAspect?: boolean;
  shiftKey?: boolean;
  minSize?: number;
}

export const MIN_SIZE_MM = 2;

/**
 * Pure function to resize a box via one of 8 handles.
 * - Corner handles default to preserving aspect ratio; shiftKey frees it.
 * - Edge handles only modify one dimension along the box's local axis.
 * - The anchor point (opposite corner or edge) remains EXACTLY fixed in world coordinates,
 *   even for rotated boxes.
 * - Sizes are clamped to minimum 2mm and never inverted or negative.
 */
export function resizeBox(
  box: BoxMm,
  handle: ResizeHandle,
  deltaMm: { x?: number; y?: number; dx?: number; dy?: number },
  options?: ResizeOptions
): BoxMm {
  const { x, y, w, h } = box;
  const rotation = box.rotation || 0;
  const minSize = Math.max(MIN_SIZE_MM, options?.minSize ?? MIN_SIZE_MM);

  const deltaX = deltaMm.dx ?? deltaMm.x ?? 0;
  const deltaY = deltaMm.dy ?? deltaMm.y ?? 0;

  // Aspect ratio preservation: corner handles default to true, freed if shiftKey is pressed
  const isCorner = handle === 'nw' || handle === 'ne' || handle === 'se' || handle === 'sw';
  const preserveAspect = options?.preserveAspect ?? (isCorner ? !options?.shiftKey : false);

  const initialRatio = w / h;
  const rad = (rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  // 1. Calculate anchor point in world coordinates before resize
  const cx0 = x + w / 2;
  const cy0 = y + h / 2;

  let localAnchor: PointMm;
  switch (handle) {
    case 'nw': localAnchor = { x: x + w, y: y + h }; break;
    case 'ne': localAnchor = { x, y: y + h }; break;
    case 'se': localAnchor = { x, y }; break;
    case 'sw': localAnchor = { x: x + w, y }; break;
    case 'n':  localAnchor = { x: x + w / 2, y: y + h }; break;
    case 's':  localAnchor = { x: x + w / 2, y }; break;
    case 'w':  localAnchor = { x: x + w, y: y + h / 2 }; break;
    case 'e':  localAnchor = { x, y: y + h / 2 }; break;
  }

  const anchorDx0 = localAnchor.x - cx0;
  const anchorDy0 = localAnchor.y - cy0;
  const worldAnchor: PointMm = {
    x: anchorDx0 * cos - anchorDy0 * sin + cx0,
    y: anchorDx0 * sin + anchorDy0 * cos + cy0,
  };

  // 2. Transform deltaMm from world to local box coordinates (inverse rotation)
  const localDx = deltaX * cos + deltaY * sin;
  const localDy = -deltaX * sin + deltaY * cos;

  // 3. Determine new width and height in local coordinate space
  let newW = w;
  let newH = h;

  if (!isCorner) {
    // Edge handles: only modify one local dimension
    if (handle === 'e') {
      newW = Math.max(minSize, w + localDx);
    } else if (handle === 'w') {
      newW = Math.max(minSize, w - localDx);
    } else if (handle === 's') {
      newH = Math.max(minSize, h + localDy);
    } else if (handle === 'n') {
      newH = Math.max(minSize, h - localDy);
    }
  } else {
    // Corner handles
    let dW = 0;
    let dH = 0;

    if (handle === 'se') {
      dW = localDx;
      dH = localDy;
    } else if (handle === 'nw') {
      dW = -localDx;
      dH = -localDy;
    } else if (handle === 'ne') {
      dW = localDx;
      dH = -localDy;
    } else if (handle === 'sw') {
      dW = -localDx;
      dH = localDy;
    }

    if (!preserveAspect) {
      newW = Math.max(minSize, w + dW);
      newH = Math.max(minSize, h + dH);
    } else {
      // Preserve aspect ratio w / h === initialRatio
      const rawW = w + dW;
      const rawH = h + dH;

      if (Math.abs(dW) >= Math.abs(dH * initialRatio)) {
        newW = Math.max(minSize, Math.max(minSize * initialRatio, rawW));
        newH = newW / initialRatio;
      } else {
        newH = Math.max(minSize, Math.max(minSize / initialRatio, rawH));
        newW = newH * initialRatio;
      }

      if (newW < minSize) {
        newW = minSize;
        newH = minSize / initialRatio;
      }
      if (newH < minSize) {
        newH = minSize;
        newW = minSize * initialRatio;
      }
    }
  }

  // 4. Position the new box so that worldAnchor remains strictly unchanged
  let anchorOffsetInNewBox: PointMm;
  switch (handle) {
    case 'nw': anchorOffsetInNewBox = { x: newW / 2, y: newH / 2 }; break;
    case 'ne': anchorOffsetInNewBox = { x: -newW / 2, y: newH / 2 }; break;
    case 'se': anchorOffsetInNewBox = { x: -newW / 2, y: -newH / 2 }; break;
    case 'sw': anchorOffsetInNewBox = { x: newW / 2, y: -newH / 2 }; break;
    case 'n':  anchorOffsetInNewBox = { x: 0, y: newH / 2 }; break;
    case 's':  anchorOffsetInNewBox = { x: 0, y: -newH / 2 }; break;
    case 'w':  anchorOffsetInNewBox = { x: newW / 2, y: 0 }; break;
    case 'e':  anchorOffsetInNewBox = { x: -newW / 2, y: 0 }; break;
  }

  const worldAnchorOffset: PointMm = {
    x: anchorOffsetInNewBox.x * cos - anchorOffsetInNewBox.y * sin,
    y: anchorOffsetInNewBox.x * sin + anchorOffsetInNewBox.y * cos,
  };

  const newCx = worldAnchor.x - worldAnchorOffset.x;
  const newCy = worldAnchor.y - worldAnchorOffset.y;

  return {
    x: newCx - newW / 2,
    y: newCy - newH / 2,
    w: newW,
    h: newH,
    rotation,
  };
}
