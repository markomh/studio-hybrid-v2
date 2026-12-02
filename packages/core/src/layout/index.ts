import { Document, Page, PuzzleElement } from '../schema';
import { computeMargins } from '../book/margins';
import { calculatePagination } from '../book/pagination';
import { measureText } from '../text';
import { getElementDefinition, ElementDefinitionNotFoundError } from '../registry';
import { layoutBorder } from './border';

export * from './border';

export interface BasePrimitive {
  elementId?: string;
  source?: string;
  zIndex?: number;
  opacity?: number;
  rotation?: number; // degrees clockwise
  rotationCenter?: { x: number; y: number }; // mm
  export?: false;
}

export interface TextLinePrimitive extends BasePrimitive {
  kind: 'text';
  text: string;
  x: number; // mm
  y: number; // mm
  widthMm: number;
  fontSizePt: number;
  fontFamily: 'sans' | 'serif' | 'comic' | 'mono';
  color: string;
  align: 'left' | 'center' | 'right';
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  caps?: boolean;
  overflow?: boolean;
}

export interface RectPrimitive extends BasePrimitive {
  kind: 'rect';
  x: number;
  y: number;
  width: number;
  height: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
  rx?: number;
  ry?: number;
}

export interface LinePrimitive extends BasePrimitive {
  kind: 'line';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  stroke: string;
  strokeWidth: number;
  strokeDasharray?: string;
}

export interface PathPrimitive extends BasePrimitive {
  kind: 'path';
  d: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
}

export interface EllipsePrimitive extends BasePrimitive {
  kind: 'ellipse';
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
}

export interface ImagePrimitive extends BasePrimitive {
  kind: 'image';
  assetId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fit: 'contain' | 'cover' | 'stretch';
  flipH: boolean;
  crop?: { x: number; y: number; w: number; h: number };
}

export type LayoutPrimitive =
  | TextLinePrimitive
  | RectPrimitive
  | LinePrimitive
  | PathPrimitive
  | EllipsePrimitive
  | ImagePrimitive;

export { MIN_CELL_MM } from '../book/print-constants';

export interface PageLayoutResult {
  pageId: string;
  widthMm: number;
  heightMm: number;
  bleedMm: number;
  margins: {
    topMm: number;
    bottomMm: number;
    insideMm: number;
    outsideMm: number;
  };
  primitives: LayoutPrimitive[];
  warnings: string[];
}

import { coverGeometry } from '../book/cover';
import { kdpData } from '../book/kdp-data';

export function layout(doc: Document, pageId?: string): PageLayoutResult {
  const isCover = pageId === 'cover' || (doc.cover && pageId === doc.cover.page.id);
  const targetPage: Page | undefined = isCover
    ? doc.cover?.page
    : pageId
    ? doc.pages.find((p) => p.id === pageId)
    : doc.pages[0];

  if (!targetPage) {
    throw new Error(`Halaman dengan id "${pageId}" tidak ditemukan.`);
  }

  let widthMm = doc.meta.trim.widthMm;
  let heightMm = doc.meta.trim.heightMm;
  const bleedMm = doc.meta.bleedMm;

  if (isCover) {
    const geom = coverGeometry(doc.meta, doc.pages.length);
    widthMm = geom.wrapTrimWidthMm;
    heightMm = geom.trimHeightMm;
  }

  const primitives: LayoutPrimitive[] = [];
  const warnings: string[] = [];

  // 1. Page background (white paper)
  primitives.push({
    kind: 'rect',
    x: 0,
    y: 0,
    width: widthMm,
    height: heightMm,
    fill: doc.meta.paper === 'cream' ? '#fbf8ee' : '#ffffff',
    stroke: '#e2e8f0',
    strokeWidth: 0.5,
  });

  const pageIndex = Math.max(0, doc.pages.findIndex((p) => p.id === targetPage.id));
  const computedMargins = isCover
    ? {
        topMm: kdpData.coverSafeMm,
        bottomMm: kdpData.coverSafeMm,
        leftMm: kdpData.coverSafeMm,
        rightMm: kdpData.coverSafeMm,
      }
    : computeMargins(doc, pageIndex);

  // 2. Safe margin boundary (dashed guide for interior)
  if (!isCover) {
    primitives.push({
      kind: 'rect',
      x: computedMargins.leftMm,
      y: computedMargins.topMm,
      width: widthMm - (computedMargins.leftMm + computedMargins.rightMm),
      height: heightMm - (computedMargins.topMm + computedMargins.bottomMm),
      fill: 'transparent',
      stroke: '#cbd5e1',
      strokeWidth: 0.25,
      strokeDasharray: '2 2',
    });
  }

  // 2b. Page border (rendered strictly within margins, behind elements)
  if (targetPage.border && targetPage.border !== 'none') {
    const borderPrimitives = layoutBorder(targetPage.border, widthMm, heightMm, computedMargins);
    primitives.push(...borderPrimitives);
  }

  // 3. Elements layout via registry definition
  for (const el of targetPage.elements) {
    if (el.hidden) continue;

    // Check if element is a derived puzzle (mirrorOf)
    if (el.type === 'puzzle' && (el as PuzzleElement).mirrorOf) {
      const mirror = (el as PuzzleElement).mirrorOf!;
      const sourcePage = doc.pages.find((p) => p.id === mirror.pageId);
      const sourceEl = sourcePage?.elements.find((e) => e.id === mirror.elementId);

      if (!sourceEl || sourceEl.type !== 'puzzle') {
        // Orphan solution: render empty placeholder marker, do NOT throw error
        primitives.push({
          kind: 'rect',
          elementId: el.id,
          x: el.x,
          y: el.y,
          width: el.w,
          height: el.h,
          fill: 'transparent',
          stroke: '#cbd5e1',
          strokeWidth: 0.25,
          strokeDasharray: '2 2',
        });
        warnings.push(`Kunci jawaban untuk puzzle (${mirror.elementId}) tidak ditemukan sumbernya.`);
        continue;
      }

      // Source puzzle found: derive layout using source params & seed, but target geometry
      const sourcePuzzle = sourceEl as PuzzleElement;
      const def = getElementDefinition(sourcePuzzle);
      if (!def) {
        continue;
      }

      const resolvedPuzzle: PuzzleElement = {
        ...sourcePuzzle,
        id: el.id,
        x: el.x,
        y: el.y,
        w: el.w,
        h: el.h,
        rotation: el.rotation ?? 0,
        opacity: el.opacity ?? 1,
        locked: el.locked ?? false,
        hidden: false,
        showSolution: true,
      };

      const elementPrimitives = def.layout(resolvedPuzzle, {
        pageWidthMm: widthMm,
        pageHeightMm: heightMm,
        margins: computedMargins,
        warnings,
      });
      primitives.push(...elementPrimitives);
      continue;
    }

    const def = getElementDefinition(el);
    if (!def) {
      throw new ElementDefinitionNotFoundError(el.type);
    }
    const elementPrimitives = def.layout(el, {
      pageWidthMm: widthMm,
      pageHeightMm: heightMm,
      margins: computedMargins,
      warnings,
    });
    primitives.push(...elementPrimitives);
  }

  // 4. Page numbering layout (F4-2)
  const pageNumbersConfig = doc.meta.pageNumbers;
  const isPageNumbersEnabled = !isCover && pageNumbersConfig?.enabled !== false;

  if (isPageNumbersEnabled) {
    const paginationList = calculatePagination(doc);
    const pagePagination = paginationList[pageIndex];

    if (pagePagination && pagePagination.style !== 'none' && pagePagination.label) {
      const offsetMm = pageNumbersConfig?.offsetMm ?? 8;
      const fontSizePt = pageNumbersConfig?.fontSizePt ?? 9;
      const fontFamily = 'sans';
      const text = pagePagination.label;
      const textWidthMm = measureText(text, fontFamily, fontSizePt);

      const isRecto = pagePagination.side === 'recto';
      const x = isRecto
        ? widthMm - computedMargins.rightMm - textWidthMm
        : computedMargins.leftMm;
      const y = heightMm - offsetMm;

      primitives.push({
        kind: 'text',
        source: 'page-number',
        text,
        x: Number(x.toFixed(4)),
        y: Number(y.toFixed(4)),
        widthMm: Number(textWidthMm.toFixed(4)),
        fontSizePt,
        fontFamily,
        color: '#000000',
        align: isRecto ? 'right' : 'left',
      });
    }
  }

  return {
    pageId: targetPage.id,
    widthMm,
    heightMm,
    bleedMm,
    margins: {
      topMm: computedMargins.topMm,
      bottomMm: computedMargins.bottomMm,
      insideMm: doc.meta.margins.insideMm,
      outsideMm: doc.meta.margins.outsideMm,
    },
    primitives,
    warnings,
  };
}
