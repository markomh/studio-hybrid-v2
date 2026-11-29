import { PointMm } from './types';

export interface RotateOptions {
  shiftKey?: boolean;
}

/**
 * Computes the clockwise rotation angle in degrees [0, 360) from an element's center
 * to a pointer position.
 * - North (12 o'clock, y < cy) is 0°
 * - East (3 o'clock, x > cx) is 90°
 * - South (6 o'clock, y > cy) is 180°
 * - West (9 o'clock, x < cx) is 270°
 * - shiftKey snaps to the nearest multiple of 15°
 */
export function rotationFromPointer(
  centerMm: PointMm,
  pointerMm: PointMm,
  options?: RotateOptions
): number {
  const dx = pointerMm.x - centerMm.x;
  const dy = pointerMm.y - centerMm.y;

  // Pointer at center defaults to 0
  if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9) {
    return 0;
  }

  // atan2(dx, -dy): North (dx=0, dy<0) yields 0
  const rad = Math.atan2(dx, -dy);
  let deg = (rad * 180) / Math.PI;

  if (deg < 0) {
    deg += 360;
  }

  deg = deg % 360;

  if (options?.shiftKey) {
    deg = Math.round(deg / 15) * 15;
    deg = deg % 360;
  }

  return Math.round(deg);
}
