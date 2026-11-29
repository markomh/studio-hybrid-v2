import { Document, margins, getElementBounds } from '@studio-hybrid/core';
import { hashDocument } from '@studio-hybrid/core';
import { PreflightState } from '../../store/documentStore';
import { i18n } from '../../i18n';

export interface PreflightDisplayInfo {
  status: 'idle' | 'checking' | 'ready' | 'issues' | 'stale';
  text: string;
  errors: number;
  warnings: number;
  time?: string;
}

/**
 * Pure function to format the preflight footer text and status.
 * Invariant: "Siap cetak" ONLY when errors === 0 AND docHash === currentHash.
 */
export function getPreflightDisplayInfo(
  preflightState: PreflightState,
  currentDoc: Document
): PreflightDisplayInfo {
  if (preflightState.isChecking) {
    return {
      status: 'checking',
      text: i18n.preflightUI.checking,
      errors: 0,
      warnings: 0,
    };
  }

  if (!preflightState.lastCheckedDocHash || !preflightState.result) {
    return {
      status: 'idle',
      text: i18n.preflightUI.uninspected,
      errors: 0,
      warnings: 0,
    };
  }

  const currentDocHash = hashDocument(currentDoc);
  if (preflightState.lastCheckedDocHash !== currentDocHash) {
    return {
      status: 'stale',
      text: i18n.preflightUI.stale,
      errors: preflightState.result.summary.errors,
      warnings: preflightState.result.summary.warnings,
    };
  }

  const { errors, warnings } = preflightState.result.summary;
  const date = new Date(preflightState.result.checkedAt);
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const time = `${hh}:${mm}`;

  if (errors === 0 && warnings === 0) {
    return {
      status: 'ready',
      text: `${i18n.preflightUI.ready} (diperiksa ${time})`,
      errors: 0,
      warnings: 0,
      time,
    };
  }

  if (errors > 0 && warnings > 0) {
    return {
      status: 'issues',
      text: `${errors} galat, ${warnings} peringatan`,
      errors,
      warnings,
      time,
    };
  }

  if (errors > 0 && warnings === 0) {
    return {
      status: 'issues',
      text: `${errors} galat`,
      errors,
      warnings: 0,
      time,
    };
  }

  // errors === 0 && warnings > 0
  return {
    status: 'issues',
    text: `${warnings} peringatan`,
    errors: 0,
    warnings,
    time,
  };
}

/**
 * Calculates new (x, y) coordinates for an element to place it completely inside page safe margins.
 */
export function calculateSafePosition(
  doc: Document,
  pageId: string,
  elementId: string
): { x: number; y: number } | null {
  const pageIndex = doc.pages.findIndex((p) => p.id === pageId);
  if (pageIndex === -1) return null;
  const page = doc.pages[pageIndex];
  const el = page.elements.find((e) => e.id === elementId);
  if (!el) return null;

  const pageMargins = margins(doc, pageIndex);
  const trimW = doc.meta.trim.widthMm;
  const trimH = doc.meta.trim.heightMm;

  const safeMinX = pageMargins.leftMm;
  const safeMaxX = trimW - pageMargins.rightMm;
  const safeMinY = pageMargins.topMm;
  const safeMaxY = trimH - pageMargins.bottomMm;

  const bounds = getElementBounds(el);
  let deltaX = 0;
  let deltaY = 0;

  if (bounds.x < safeMinX) {
    deltaX = safeMinX - bounds.x;
  } else if (bounds.x + bounds.w > safeMaxX) {
    deltaX = safeMaxX - (bounds.x + bounds.w);
  }

  if (bounds.y < safeMinY) {
    deltaY = safeMinY - bounds.y;
  } else if (bounds.y + bounds.h > safeMaxY) {
    deltaY = safeMaxY - (bounds.y + bounds.h);
  }

  return {
    x: Number((el.x + deltaX).toFixed(2)),
    y: Number((el.y + deltaY).toFixed(2)),
  };
}

/**
 * Debounce scheduler for preflight execution.
 * Debounces successive changes by delayMs (default 1000ms).
 */
export class PreflightScheduler {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly delayMs: number;
  private readonly onRun: () => void;

  constructor(onRun: () => void, delayMs = 1000) {
    this.onRun = onRun;
    this.delayMs = delayMs;
  }

  trigger(): void {
    if (this.timer) {
      clearTimeout(this.timer);
    }
    this.timer = setTimeout(() => {
      this.timer = null;
      this.onRun();
    }, this.delayMs);
  }

  flush(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.onRun();
  }

  cancel(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  isScheduled(): boolean {
    return this.timer !== null;
  }
}
