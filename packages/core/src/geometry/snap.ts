import { RectMm } from './types';

export type SnapGuideKind = 'smart' | 'grid';

export interface SnapGuide {
  pos: number;
  orientation: 'h' | 'v';
  kind?: SnapGuideKind;
  spanStart?: number;
  spanEnd?: number;
}

export interface SnapResult {
  dx: number;
  dy: number;
  guides: SnapGuide[];
}

export interface SnapTarget {
  value: number;
  orientation: 'h' | 'v';
  spanStart?: number;
  spanEnd?: number;
}

export interface SnapOptions {
  smartAlign?: boolean;
  snapToGrid?: boolean;
  gridSizeMm?: number;
  thresholdMm?: number;
}

function mergeSpan(targets: SnapTarget[]): SnapGuide {
  const first = targets[0];
  let minStart = Infinity;
  let maxEnd = -Infinity;
  let hasSpan = false;

  for (const t of targets) {
    if (typeof t.spanStart === 'number' && typeof t.spanEnd === 'number') {
      hasSpan = true;
      if (t.spanStart < minStart) minStart = t.spanStart;
      if (t.spanEnd > maxEnd) maxEnd = t.spanEnd;
    }
  }

  if (hasSpan) {
    return {
      pos: first.value,
      orientation: first.orientation,
      spanStart: minStart,
      spanEnd: maxEnd,
    };
  }

  return { pos: first.value, orientation: first.orientation };
}

/**
 * Pure function to calculate snapping against explicit target lines.
 * Snaps the edges and center of movingBox to targets within thresholdMm.
 */
export function snap(
  movingBox: RectMm,
  targets: SnapTarget[],
  thresholdMm: number
): SnapResult {
  const result: SnapResult = { dx: 0, dy: 0, guides: [] };

  const movingLinesH = [
    movingBox.y, // top
    movingBox.y + movingBox.h / 2, // center
    movingBox.y + movingBox.h, // bottom
  ];

  const movingLinesV = [
    movingBox.x, // left
    movingBox.x + movingBox.w / 2, // center
    movingBox.x + movingBox.w, // right
  ];

  let bestDx = Infinity;
  let bestDy = Infinity;
  const activeTargetsH: SnapTarget[] = [];
  const activeTargetsV: SnapTarget[] = [];

  // Snap Vertical (X axis)
  for (const target of targets.filter((t) => t.orientation === 'v')) {
    for (const m of movingLinesV) {
      const diff = target.value - m;
      if (Math.abs(diff) <= thresholdMm) {
        if (Math.abs(diff) < Math.abs(bestDx)) {
          bestDx = diff;
          activeTargetsV.length = 0;
          activeTargetsV.push(target);
        } else if (Math.abs(diff) === Math.abs(bestDx)) {
          activeTargetsV.push(target);
        }
      }
    }
  }

  // Snap Horizontal (Y axis)
  for (const target of targets.filter((t) => t.orientation === 'h')) {
    for (const m of movingLinesH) {
      const diff = target.value - m;
      if (Math.abs(diff) <= thresholdMm) {
        if (Math.abs(diff) < Math.abs(bestDy)) {
          bestDy = diff;
          activeTargetsH.length = 0;
          activeTargetsH.push(target);
        } else if (Math.abs(diff) === Math.abs(bestDy)) {
          activeTargetsH.push(target);
        }
      }
    }
  }

  if (bestDx !== Infinity) {
    result.dx = bestDx;
    const byPos = new Map<number, SnapTarget[]>();
    for (const t of activeTargetsV) {
      const list = byPos.get(t.value) ?? [];
      list.push(t);
      byPos.set(t.value, list);
    }
    for (const group of byPos.values()) {
      result.guides.push(mergeSpan(group));
    }
  }

  if (bestDy !== Infinity) {
    result.dy = bestDy;
    const byPos = new Map<number, SnapTarget[]>();
    for (const t of activeTargetsH) {
      const list = byPos.get(t.value) ?? [];
      list.push(t);
      byPos.set(t.value, list);
    }
    for (const group of byPos.values()) {
      result.guides.push(mergeSpan(group));
    }
  }

  return result;
}

/**
 * Pure function to snap box outer edges (left/right, top/bottom) to uniform grid lines in mm.
 */
export function snapToGrid(
  movingBox: RectMm,
  gridSizeMm: number,
  thresholdMm?: number
): SnapResult {
  if (!Number.isFinite(gridSizeMm) || gridSizeMm <= 0) {
    return { dx: 0, dy: 0, guides: [] };
  }

  const effectiveThreshold =
    typeof thresholdMm === 'number' && thresholdMm >= 0 ? thresholdMm : gridSizeMm / 2;

  const movingEdgesV = [movingBox.x, movingBox.x + movingBox.w];
  const movingEdgesH = [movingBox.y, movingBox.y + movingBox.h];

  let bestDx = Infinity;
  let snappedXPos: number | null = null;
  for (const edge of movingEdgesV) {
    const nearest = Math.round(edge / gridSizeMm) * gridSizeMm;
    const diff = nearest - edge;
    if (Math.abs(diff) <= effectiveThreshold && Math.abs(diff) < Math.abs(bestDx)) {
      bestDx = diff;
      snappedXPos = nearest;
    }
  }

  let bestDy = Infinity;
  let snappedYPos: number | null = null;
  for (const edge of movingEdgesH) {
    const nearest = Math.round(edge / gridSizeMm) * gridSizeMm;
    const diff = nearest - edge;
    if (Math.abs(diff) <= effectiveThreshold && Math.abs(diff) < Math.abs(bestDy)) {
      bestDy = diff;
      snappedYPos = nearest;
    }
  }

  const guides: SnapGuide[] = [];
  const dx = snappedXPos !== null ? bestDx : 0;
  const dy = snappedYPos !== null ? bestDy : 0;

  if (snappedXPos !== null) {
    guides.push({ pos: snappedXPos, orientation: 'v', kind: 'grid' });
  }
  if (snappedYPos !== null) {
    guides.push({ pos: snappedYPos, orientation: 'h', kind: 'grid' });
  }

  return { dx, dy, guides };
}

/**
 * Unified snap helper supporting independent Smart Align and Snap-to-Grid toggles.
 * Selects the closest snap per axis without fighting between smart targets and grid lines.
 */
export function computeSnap(
  movingBox: RectMm,
  targets: SnapTarget[],
  options: SnapOptions
): SnapResult {
  const smartEnabled = Boolean(options.smartAlign);
  const gridEnabled = Boolean(options.snapToGrid) && (options.gridSizeMm ?? 0) > 0;

  if (!smartEnabled && !gridEnabled) {
    return { dx: 0, dy: 0, guides: [] };
  }

  const thresholdMm = options.thresholdMm ?? 2;
  const smartResult = smartEnabled ? snap(movingBox, targets, thresholdMm) : null;
  const gridResult = gridEnabled
    ? snapToGrid(movingBox, options.gridSizeMm!, thresholdMm)
    : null;

  const smartGuidesV = smartResult?.guides.filter((g) => g.orientation === 'v') ?? [];
  const smartGuidesH = smartResult?.guides.filter((g) => g.orientation === 'h') ?? [];
  const gridGuidesV = gridResult?.guides.filter((g) => g.orientation === 'v') ?? [];
  const gridGuidesH = gridResult?.guides.filter((g) => g.orientation === 'h') ?? [];

  const hasSmartX = smartGuidesV.length > 0;
  const hasGridX = gridGuidesV.length > 0;
  const hasSmartY = smartGuidesH.length > 0;
  const hasGridY = gridGuidesH.length > 0;

  let dx = 0;
  let guidesV: SnapGuide[] = [];
  if (hasSmartX && hasGridX) {
    if (Math.abs(smartResult!.dx) <= Math.abs(gridResult!.dx)) {
      dx = smartResult!.dx;
      guidesV = smartGuidesV.map((g) => ({ ...g, kind: 'smart' }));
    } else {
      dx = gridResult!.dx;
      guidesV = gridGuidesV;
    }
  } else if (hasSmartX) {
    dx = smartResult!.dx;
    guidesV = smartGuidesV.map((g) => ({ ...g, kind: 'smart' }));
  } else if (hasGridX) {
    dx = gridResult!.dx;
    guidesV = gridGuidesV;
  }

  let dy = 0;
  let guidesH: SnapGuide[] = [];
  if (hasSmartY && hasGridY) {
    if (Math.abs(smartResult!.dy) <= Math.abs(gridResult!.dy)) {
      dy = smartResult!.dy;
      guidesH = smartGuidesH.map((g) => ({ ...g, kind: 'smart' }));
    } else {
      dy = gridResult!.dy;
      guidesH = gridGuidesH;
    }
  } else if (hasSmartY) {
    dy = smartResult!.dy;
    guidesH = smartGuidesH.map((g) => ({ ...g, kind: 'smart' }));
  } else if (hasGridY) {
    dy = gridResult!.dy;
    guidesH = gridGuidesH;
  }

  return {
    dx,
    dy,
    guides: [...guidesV, ...guidesH],
  };
}

