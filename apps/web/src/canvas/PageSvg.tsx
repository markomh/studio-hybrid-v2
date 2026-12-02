import React, { useRef, useState, useCallback, useMemo, useEffect, useId } from 'react';
import {
  Document,
  Page,
  layout,
  PageLayoutResult,
  LayoutPrimitive,
  computeMargins,
  marqueeSelect,
  Element,
  resizeBox,
  rotationFromPointer,
  ResizeHandle,
  BoxMm,
  computeSnap,
  SnapTarget,
  SnapGuide,
  getSelectionBounds,
  getElementBounds,
  GroupElement,
  getElementDefinition,
  coverGeometry,
  ungroup,
} from '@studio-hybrid/core';
import { i18n } from '../i18n';
import { SelectionOverlay } from './SelectionOverlay';
import { useAssetUrls } from '../shell/AssetContext';

export interface PageSvgProps {
  document: Document;
  pageId: string;
  zoom?: number;
  showGuides?: boolean;
  isMonochrome?: boolean;
  smartAlign?: boolean;
  snapToGrid?: boolean;
  gridSizeMm?: number;
  selectedElementId?: string | null;
  selectedIds?: string[];
  onSelectElement?: (id: string | null, multi?: boolean, deepSelect?: boolean) => void;
  onClearSelection?: () => void;
  onMoveElement?: (elementId: string, x: number, y: number) => void;
  onMoveSelection?: (deltaMm: { dx: number; dy: number }) => void;
  onUpdateElement?: (elementId: string, updates: Partial<Element>) => void;
  onMarqueeSelect?: (selectedIds: string[], multi?: boolean) => void;
  onCycleSelection?: (direction: 'next' | 'prev') => void;
  onDropPaletteItem?: (paletteId: string, pointMm: { x: number; y: number }) => void;
}

const FONT_MAP: Record<string, string> = {
  sans: 'Liberation Sans, sans-serif',
  serif: 'Liberation Serif, serif',
  comic: 'Comic Neue, cursive, sans-serif',
  mono: 'Liberation Mono, monospace',
};

function findElementInChildren(children: Element[], elementId: string): Element | undefined {
  for (const child of children) {
    if (child.id === elementId) return child;
    const def = getElementDefinition(child);
    if (def?.capabilities.isGroup && 'children' in child && Array.isArray((child as GroupElement).children)) {
      const nested = findElementInChildren((child as GroupElement).children, elementId);
      if (nested) return nested;
    }
  }
  return undefined;
}

function findElementAndParentGroup(
  page: Page | undefined,
  elementId: string
): { element: Element; parentGroup?: GroupElement } | null {
  if (!page) return null;
  for (const el of page.elements) {
    if (el.id === elementId) {
      return { element: el };
    }
    const def = getElementDefinition(el);
    if (def?.capabilities.isGroup && 'children' in el && Array.isArray((el as GroupElement).children)) {
      const group = el as GroupElement;
      const found = findElementInChildren(group.children, elementId);
      if (found) {
        return { element: found, parentGroup: group };
      }
    }
  }
  return null;
}

function collectDescendantIds(el: Element, out: Set<string>): void {
  const def = getElementDefinition(el);
  if (def?.capabilities.isGroup && 'children' in el && Array.isArray((el as GroupElement).children)) {
    for (const child of (el as GroupElement).children) {
      out.add(child.id);
      collectDescendantIds(child, out);
    }
  }
}

export function PageSvg({
  document,
  pageId,
  zoom = 1,
  showGuides = true,
  isMonochrome = false,
  smartAlign = true,
  snapToGrid = false,
  gridSizeMm = 5,
  selectedElementId = null,
  selectedIds: propSelectedIds,
  onSelectElement,
  onClearSelection,
  onMoveElement,
  onMoveSelection,
  onUpdateElement,
  onMarqueeSelect,
  onCycleSelection,
  onDropPaletteItem,
}: PageSvgProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const gridPatternId = useId();
  const { resolveAssetId } = useAssetUrls();

  // Active selection IDs: prefer propSelectedIds if provided, fallback to selectedElementId
  const selectedIds = useMemo(() => {
    if (propSelectedIds !== undefined) return propSelectedIds;
    return selectedElementId ? [selectedElementId] : [];
  }, [propSelectedIds, selectedElementId]);

  const isCover = pageId === 'cover' || (document.cover && pageId === document.cover.page.id);
  const resolvedPageId = useMemo(() => {
    if (isCover) return pageId;
    if (document.pages.some((p) => p.id === pageId)) return pageId;
    return document.pages[0]?.id || pageId;
  }, [isCover, document.pages, pageId]);

  // Layout is calculated purely by core.layout (I-6)
  const layoutResult: PageLayoutResult = useMemo(() => {
    try {
      return layout(document, resolvedPageId);
    } catch (err) {
      console.error('Layout computation failed for page:', resolvedPageId, err);
      const widthMm = document.meta.trim.widthMm;
      const heightMm = document.meta.trim.heightMm;
      return {
        pageId: resolvedPageId,
        widthMm,
        heightMm,
        bleedMm: document.meta.bleedMm,
        margins: { topMm: 12.7, bottomMm: 12.7, insideMm: 15, outsideMm: 12.7 },
        primitives: [
          {
            kind: 'rect',
            x: 0,
            y: 0,
            width: widthMm,
            height: heightMm,
            fill: '#ffffff',
            stroke: '#ef4444',
            strokeWidth: 0.5,
          },
          {
            kind: 'text',
            text: 'Gagal merender tata letak halaman',
            x: widthMm / 2,
            y: heightMm / 2,
            widthMm: widthMm - 20,
            fontSizePt: 12,
            fontFamily: 'sans',
            color: '#ef4444',
            align: 'center',
          },
        ],
        warnings: [err instanceof Error ? err.message : String(err)],
      };
    }
  }, [document, resolvedPageId]);

  const targetPage = isCover ? document.cover?.page : document.pages.find((p) => p.id === resolvedPageId);
  const coverGeom = useMemo(() => {
    return isCover ? coverGeometry(document.meta, document.pages.length) : null;
  }, [isCover, document.meta, document.pages.length]);

  const pageIndex = Math.max(0, document.pages.findIndex((p) => p.id === resolvedPageId));
  const margins = computeMargins(document, pageIndex);
  const bleedMm = document.meta.bleedMm;
  const widthMm = layoutResult.widthMm;
  const heightMm = layoutResult.heightMm;
  const isEmpty = !targetPage || targetPage.elements.length === 0;

  // Selected elements objects (supports both top-level elements/groups and deep-selected children)
  const selectedElements: Element[] = useMemo(() => {
    if (!targetPage || selectedIds.length === 0) return [];
    const results: Element[] = [];
    for (const el of targetPage.elements) {
      if (selectedIds.includes(el.id)) {
        results.push(el);
        continue;
      }
      const def = getElementDefinition(el);
      if (def?.capabilities.isGroup && 'children' in el) {
        const worldChildren = ungroup(el as GroupElement);
        for (const child of worldChildren) {
          if (selectedIds.includes(child.id)) {
            results.push(child);
          }
        }
      }
    }
    return results;
  }, [targetPage, selectedIds]);

  // All primitive elementIds that should follow drag/transform preview (includes children of selected groups)
  const selectedPrimitiveIds = useMemo(() => {
    const ids = new Set<string>(selectedIds);
    if (targetPage) {
      for (const el of targetPage.elements) {
        if (selectedIds.includes(el.id)) {
          collectDescendantIds(el, ids);
        }
      }
    }
    return ids;
  }, [targetPage, selectedIds]);

  // Dragging state: temporary visual preview without touching store (B-4, I-5)
  const [dragOffset, setDragOffset] = useState<{ dx: number; dy: number } | null>(null);
  const [dragSession, setDragSession] = useState<{
    elementId: string;
    startClientX: number;
    startClientY: number;
    pixelsPerMm: number;
    isLocked: boolean;
  } | null>(null);

  // Transform session (resize or rotate)
  const [transformSession, setTransformSession] = useState<{
    mode: 'resize' | 'rotate';
    elementId: string;
    handle?: ResizeHandle;
    initialBox: BoxMm;
    startPointerMm: { x: number; y: number };
    centerMm: { x: number; y: number };
  } | null>(null);
  
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);

  useEffect(() => {
    if (!smartAlign && !snapToGrid) {
      setSnapGuides([]);
    }
  }, [smartAlign, snapToGrid]);

  const [previewBox, setPreviewBox] = useState<BoxMm | null>(null);
  const [previewRotation, setPreviewRotation] = useState<number | null>(null);

  // Marquee selection state
  const [marquee, setMarquee] = useState<{
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
    isShift: boolean;
  } | null>(null);

  // Maps mouse client coordinates to SVG mm coordinate space
  const clientToMm = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
      if (!svgRef.current) return { x: 0, y: 0 };
      const rect = svgRef.current.getBoundingClientRect();
      const vX = showGuides ? -bleedMm : 0;
      const vY = showGuides ? -bleedMm : 0;
      const vW = showGuides ? widthMm + 2 * bleedMm : widthMm;
      const vH = showGuides ? heightMm + 2 * bleedMm : heightMm;

      const normX = (clientX - rect.left) / rect.width;
      const normY = (clientY - rect.top) / rect.height;

      return {
        x: vX + normX * vW,
        y: vY + normY * vH,
      };
    },
    [showGuides, bleedMm, widthMm, heightMm]
  );

  // Handle Resize Start
  const handleResizeStart = useCallback(
    (handle: ResizeHandle, e: React.MouseEvent) => {
      e.stopPropagation();
      if (selectedElements.length !== 1) return;
      const el = selectedElements[0];
      if (el.locked) return;

      const startPoint = clientToMm(e.clientX, e.clientY);
      const initialBox: BoxMm = {
        x: el.x,
        y: el.y,
        w: el.w,
        h: el.h,
        rotation: el.rotation || 0,
      };

      setTransformSession({
        mode: 'resize',
        elementId: el.id,
        handle,
        initialBox,
        startPointerMm: startPoint,
        centerMm: { x: el.x + el.w / 2, y: el.y + el.h / 2 },
      });
      setPreviewBox(initialBox);
    },
    [selectedElements, clientToMm]
  );

  // Handle Rotate Start
  const handleRotateStart = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (selectedElements.length !== 1) return;
      const el = selectedElements[0];
      if (el.locked) return;

      const startPoint = clientToMm(e.clientX, e.clientY);
      const centerMm = { x: el.x + el.w / 2, y: el.y + el.h / 2 };

      setTransformSession({
        mode: 'rotate',
        elementId: el.id,
        initialBox: {
          x: el.x,
          y: el.y,
          w: el.w,
          h: el.h,
          rotation: el.rotation || 0,
        },
        startPointerMm: startPoint,
        centerMm,
      });
      setPreviewRotation(el.rotation || 0);
    },
    [selectedElements, clientToMm]
  );

  // Pointer down on element
  const handleElementMouseDown = useCallback(
    (e: React.MouseEvent, elementId: string) => {
      e.stopPropagation();

      const hit = findElementAndParentGroup(targetPage, elementId);
      let effectiveId = elementId;
      let isLocked = Boolean(hit?.element.locked);

      if (hit?.parentGroup) {
        const isDeepActive =
          selectedIds.includes(elementId) ||
          (e.shiftKey && hit.parentGroup.children.some((c) => selectedIds.includes(c.id)));
        if (!isDeepActive) {
          effectiveId = hit.parentGroup.id;
          isLocked = Boolean(hit.parentGroup.locked);
        } else {
          effectiveId = elementId;
          isLocked = Boolean(hit.parentGroup.locked || hit.element.locked);
        }
      }

      const isAlreadySelected = selectedIds.includes(effectiveId);

      if (e.shiftKey) {
        onSelectElement?.(effectiveId, true);
      } else if (!isAlreadySelected) {
        onSelectElement?.(effectiveId, false);
      }

      if (svgRef.current) {
        const svgRect = svgRef.current.getBoundingClientRect();
        const pixelsPerMm = svgRect.width / widthMm;

        setDragSession({
          elementId: effectiveId,
          startClientX: e.clientX,
          startClientY: e.clientY,
          pixelsPerMm,
          isLocked,
        });
        setDragOffset({ dx: 0, dy: 0 });
      }
    },
    [targetPage, selectedIds, onSelectElement, widthMm]
  );

  // Keyboard handlers
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // If child is selected, select its parent group
        if (selectedIds.length === 1 && targetPage) {
          const selectedId = selectedIds[0];
          const parentGroup = targetPage.elements.find((el) => {
            const def = getElementDefinition(el);
            return (
              def &&
              def.capabilities.isGroup &&
              'children' in el &&
              Array.isArray((el as GroupElement).children) &&
              (el as GroupElement).children.some((c: Element) => c.id === selectedId)
            );
          });
          if (parentGroup) {
            onSelectElement?.(parentGroup.id, false);
            return;
          }
        }
        onClearSelection?.();
      }

      // Selection cycling (F3-B3)
      if (e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        onCycleSelection?.(e.key === 'ArrowRight' ? 'next' : 'prev');
        return;
      }

      // Arrow keys movement (F3-B3)
      if (selectedIds.length > 0 && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        const dist = e.shiftKey ? 10 : 1;
        let dx = 0;
        let dy = 0;

        if (e.key === 'ArrowLeft') dx = -dist;
        else if (e.key === 'ArrowRight') dx = dist;
        else if (e.key === 'ArrowUp') dy = -dist;
        else if (e.key === 'ArrowDown') dy = dist;

        if (dx !== 0 || dy !== 0) {
          onMoveSelection?.({ dx, dy });
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIds, targetPage, onSelectElement, onClearSelection]);

  // Double click for deep selection
  const handleElementDoubleClick = useCallback(
    (e: React.MouseEvent, elementId: string) => {
      e.stopPropagation();
      onSelectElement?.(elementId, false, true);
    },
    [onSelectElement]
  );

  // Pointer down on canvas background (starts marquee)
  const handleBackgroundMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return; // Only primary mouse button

      const point = clientToMm(e.clientX, e.clientY);
      if (!e.shiftKey) {
        onClearSelection?.();
      }
      setMarquee({
        startX: point.x,
        startY: point.y,
        currentX: point.x,
        currentY: point.y,
        isShift: e.shiftKey,
      });
    },
    [clientToMm]
  );

  // Pointer move: update temporary preview only (NO store writes! B-4)
  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (transformSession) {
        const currentMm = clientToMm(e.clientX, e.clientY);
        if (transformSession.mode === 'resize' && transformSession.handle) {
          const deltaMm = {
            dx: currentMm.x - transformSession.startPointerMm.x,
            dy: currentMm.y - transformSession.startPointerMm.y,
          };
          const newBox = resizeBox(transformSession.initialBox, transformSession.handle, deltaMm, {
            shiftKey: e.shiftKey,
          });
          setPreviewBox(newBox);
        } else if (transformSession.mode === 'rotate') {
          const deg = rotationFromPointer(transformSession.centerMm, currentMm, {
            shiftKey: e.shiftKey,
          });
          setPreviewRotation(deg);
        }
      } else if (dragSession) {
        if (dragSession.isLocked) return; // Locked elements do not move

        const deltaPxX = e.clientX - dragSession.startClientX;
        const deltaPxY = e.clientY - dragSession.startClientY;

        let deltaMmX = deltaPxX / dragSession.pixelsPerMm;
        let deltaMmY = deltaPxY / dragSession.pixelsPerMm;

        // Snapping (Smart Align & Snap to Grid)
        let activeGuides: SnapGuide[] = [];
        if ((smartAlign || snapToGrid) && !e.altKey && selectedElements.length > 0) {
          const thresholdPx = 6;
          const thresholdMm = thresholdPx / dragSession.pixelsPerMm;

          const currentSelectionBounds = getSelectionBounds(selectedElements);
          if (currentSelectionBounds) {
            const movingBox = {
              ...currentSelectionBounds,
              x: currentSelectionBounds.x + deltaMmX,
              y: currentSelectionBounds.y + deltaMmY,
            };

            const targets: SnapTarget[] = [];
            if (smartAlign) {
              targets.push(
                { value: 0, orientation: 'v', spanStart: 0, spanEnd: heightMm },
                { value: widthMm, orientation: 'v', spanStart: 0, spanEnd: heightMm },
                { value: widthMm / 2, orientation: 'v', spanStart: 0, spanEnd: heightMm },
                { value: 0, orientation: 'h', spanStart: 0, spanEnd: widthMm },
                { value: heightMm, orientation: 'h', spanStart: 0, spanEnd: widthMm },
                { value: heightMm / 2, orientation: 'h', spanStart: 0, spanEnd: widthMm },
                {
                  value: margins.leftMm,
                  orientation: 'v',
                  spanStart: margins.topMm,
                  spanEnd: heightMm - margins.bottomMm,
                },
                {
                  value: widthMm - margins.rightMm,
                  orientation: 'v',
                  spanStart: margins.topMm,
                  spanEnd: heightMm - margins.bottomMm,
                },
                {
                  value: margins.topMm,
                  orientation: 'h',
                  spanStart: margins.leftMm,
                  spanEnd: widthMm - margins.rightMm,
                },
                {
                  value: heightMm - margins.bottomMm,
                  orientation: 'h',
                  spanStart: margins.leftMm,
                  spanEnd: widthMm - margins.rightMm,
                }
              );

              if (targetPage) {
                for (const el of targetPage.elements) {
                  if (selectedIds.includes(el.id)) continue;
                  const elDef = getElementDefinition(el);
                  if (
                    elDef?.capabilities.isGroup &&
                    'children' in el &&
                    (el as GroupElement).children.some((c) => selectedIds.includes(c.id))
                  ) {
                    continue;
                  }
                  const b = getElementBounds(el);
                  const spanMinY = Math.min(b.y, movingBox.y);
                  const spanMaxY = Math.max(b.y + b.h, movingBox.y + movingBox.h);
                  const spanMinX = Math.min(b.x, movingBox.x);
                  const spanMaxX = Math.max(b.x + b.w, movingBox.x + movingBox.w);
                  targets.push({ value: b.x, orientation: 'v', spanStart: spanMinY, spanEnd: spanMaxY });
                  targets.push({ value: b.x + b.w / 2, orientation: 'v', spanStart: spanMinY, spanEnd: spanMaxY });
                  targets.push({ value: b.x + b.w, orientation: 'v', spanStart: spanMinY, spanEnd: spanMaxY });
                  targets.push({ value: b.y, orientation: 'h', spanStart: spanMinX, spanEnd: spanMaxX });
                  targets.push({ value: b.y + b.h / 2, orientation: 'h', spanStart: spanMinX, spanEnd: spanMaxX });
                  targets.push({ value: b.y + b.h, orientation: 'h', spanStart: spanMinX, spanEnd: spanMaxX });
                }
              }
            }

            const snapResult = computeSnap(movingBox, targets, {
              smartAlign,
              snapToGrid,
              gridSizeMm,
              thresholdMm,
            });
            deltaMmX += snapResult.dx;
            deltaMmY += snapResult.dy;
            activeGuides = snapResult.guides;
          }
        }

        setDragOffset({ dx: deltaMmX, dy: deltaMmY });
        setSnapGuides(activeGuides);
      } else if (marquee) {
        const point = clientToMm(e.clientX, e.clientY);
        setMarquee((prev) => (prev ? { ...prev, currentX: point.x, currentY: point.y } : null));
      }
    },
    [
      transformSession,
      dragSession,
      marquee,
      clientToMm,
      selectedElements,
      widthMm,
      heightMm,
      margins,
      targetPage,
      selectedIds,
      smartAlign,
      snapToGrid,
      gridSizeMm,
    ]
  );

  // Pointer up: commit single transaction if transformed or dragged, or finalize marquee
  const handleMouseUp = useCallback(() => {
    if (transformSession) {
      if (transformSession.mode === 'resize' && previewBox) {
        const changed =
          Math.abs(previewBox.x - transformSession.initialBox.x) > 0.001 ||
          Math.abs(previewBox.y - transformSession.initialBox.y) > 0.001 ||
          Math.abs(previewBox.w - transformSession.initialBox.w) > 0.001 ||
          Math.abs(previewBox.h - transformSession.initialBox.h) > 0.001;

        if (changed) {
          onUpdateElement?.(transformSession.elementId, {
            x: previewBox.x,
            y: previewBox.y,
            w: previewBox.w,
            h: previewBox.h,
          });
        }
      } else if (transformSession.mode === 'rotate' && previewRotation !== null) {
        const initialRot = transformSession.initialBox.rotation || 0;
        if (previewRotation !== initialRot) {
          onUpdateElement?.(transformSession.elementId, {
            rotation: previewRotation,
          });
        }
      }

      setTransformSession(null);
      setPreviewBox(null);
      setPreviewRotation(null);
    }

    if (dragSession) {
      const finalOffset = dragOffset;
      const wasLocked = dragSession.isLocked;
      const elementId = dragSession.elementId;

      setDragSession(null);
      setDragOffset(null);
      setSnapGuides([]);

      if (!wasLocked && finalOffset) {
        const moved = Math.abs(finalOffset.dx) > 0.01 || Math.abs(finalOffset.dy) > 0.01;
        if (moved) {
          if (onMoveSelection) {
            onMoveSelection(finalOffset);
          } else if (onMoveElement && targetPage) {
            const targetEl = targetPage.elements.find((el) => el.id === elementId);
            if (targetEl) {
              onMoveElement(elementId, targetEl.x + finalOffset.dx, targetEl.y + finalOffset.dy);
            }
          }
        }
      }
    }

    if (marquee) {
      const minX = Math.min(marquee.startX, marquee.currentX);
      const maxX = Math.max(marquee.startX, marquee.currentX);
      const minY = Math.min(marquee.startY, marquee.currentY);
      const maxY = Math.max(marquee.startY, marquee.currentY);
      const w = maxX - minX;
      const h = maxY - minY;

      const isDragMarquee = w > 1 || h > 1;

      if (isDragMarquee && targetPage) {
        const hitElements = marqueeSelect(targetPage, { x: minX, y: minY, w, h });
        const hitIds = hitElements.map((el) => el.id);
        if (onMarqueeSelect) {
          onMarqueeSelect(hitIds, marquee.isShift);
        } else if (onSelectElement) {
          if (hitIds.length === 1) {
            onSelectElement(hitIds[0], marquee.isShift);
          } else if (hitIds.length > 1) {
            hitIds.forEach((id) => onSelectElement(id, true));
          } else if (!marquee.isShift) {
            onClearSelection?.();
          }
        }
      } else if (!isDragMarquee) {
        // Simple click on empty canvas: clear selection
        onClearSelection?.();
      }

      setMarquee(null);
    }
  }, [
    transformSession,
    previewBox,
    previewRotation,
    dragSession,
    dragOffset,
    marquee,
    targetPage,
    onUpdateElement,
    onMoveSelection,
    onMoveElement,
    onMarqueeSelect,
    onSelectElement,
    onClearSelection,
  ]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      let paletteId = e.dataTransfer.getData('text/plain');
      if (!paletteId) {
        try {
          const raw = e.dataTransfer.getData('application/json');
          if (raw) {
            const parsed = JSON.parse(raw);
            paletteId = parsed?.paletteId || '';
          }
        } catch {
          // ignore
        }
      }

      if (paletteId && onDropPaletteItem) {
        const pointMm = clientToMm(e.clientX, e.clientY);
        onDropPaletteItem(paletteId, pointMm);
      }
    },
    [clientToMm, onDropPaletteItem]
  );

  // Total viewBox includes bleed area if guides are shown or standard trim
  const viewBoxX = showGuides ? -bleedMm : 0;
  const viewBoxY = showGuides ? -bleedMm : 0;
  const viewBoxWidth = showGuides ? widthMm + 2 * bleedMm : widthMm;
  const viewBoxHeight = showGuides ? heightMm + 2 * bleedMm : heightMm;

  return (
    <div
      className="relative inline-block shadow-[var(--shadow-md)] border border-[var(--color-border)] bg-[var(--color-surface)] select-none transition-all"
      style={{ filter: isMonochrome ? 'grayscale(100%)' : 'none' }}
    >
      <svg
        ref={svgRef}
        data-testid="page-svg"
        viewBox={`${viewBoxX} ${viewBoxY} ${viewBoxWidth} ${viewBoxHeight}`}
        style={{
          width: `${viewBoxWidth * zoom}mm`,
          height: `${viewBoxHeight * zoom}mm`,
        }}
        onMouseDown={handleBackgroundMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        {/* Render primitives (background paper and elements) */}
        {(() => {
          let textCounter = 0;
          const rotatingGroup =
            selectedElements.length === 1 &&
            transformSession?.mode === 'rotate' &&
            previewRotation !== null &&
            getElementDefinition(selectedElements[0])?.capabilities.isGroup
              ? (selectedElements[0] as GroupElement)
              : null;
          const rotatingGroupDelta =
            rotatingGroup && previewRotation !== null
              ? previewRotation - (rotatingGroup.rotation || 0)
              : 0;
          const rotatingGroupCenter = rotatingGroup
            ? {
                x: rotatingGroup.x + rotatingGroup.w / 2,
                y: rotatingGroup.y + rotatingGroup.h / 2,
              }
            : null;

          return layoutResult.primitives.map((p: LayoutPrimitive, index: number) => {
            const currentTextIdx = p.kind === 'text' ? textCounter++ : -1;
          const isSelected = Boolean(p.elementId && selectedPrimitiveIds.has(p.elementId));
          const isSingleNonGroupSelected =
            isSelected && selectedIds.length === 1 && !rotatingGroup;
          const dx = isSelected && dragOffset ? dragOffset.dx : 0;
          const dy = isSelected && dragOffset ? dragOffset.dy : 0;
          const rot =
            isSingleNonGroupSelected && previewRotation !== null
              ? previewRotation
              : (p.rotation || 0);
          const center = p.rotationCenter || (p.kind === 'rect' ? { x: p.x + p.width / 2, y: p.y + p.height / 2 } : { x: 0, y: 0 });

          let transformStr: string | undefined;
          if (dx || dy || rot || (isSelected && rotatingGroupDelta && rotatingGroupCenter)) {
            const parts: string[] = [];
            if (dx || dy) parts.push(`translate(${dx} ${dy})`);
            if (isSelected && rotatingGroupDelta && rotatingGroupCenter) {
              parts.push(`rotate(${rotatingGroupDelta} ${rotatingGroupCenter.x} ${rotatingGroupCenter.y})`);
            }
            if (rot) parts.push(`rotate(${rot} ${center.x} ${center.y})`);
            transformStr = parts.join(' ');
          }

          const commonProps = {
            'data-element-id': p.elementId,
            'data-testid': p.elementId ? `element-${p.elementId}` : undefined,
            transform: transformStr,
            onMouseDown: p.elementId ? (e: React.MouseEvent) => handleElementMouseDown(e, p.elementId!) : undefined,
            onDoubleClick: p.elementId ? (e: React.MouseEvent) => handleElementDoubleClick(e, p.elementId!) : undefined,
          };

          if (p.kind === 'rect') {
            return (
              <rect
                key={index}
                {...commonProps}
                x={p.x}
                y={p.y}
                width={p.width}
                height={p.height}
                rx={p.rx}
                ry={p.ry}
                fill={p.fill || 'none'}
                stroke={p.stroke || 'none'}
                strokeWidth={p.strokeWidth || 0}
                strokeDasharray={p.strokeDasharray}
                vectorEffect="non-scaling-stroke"
              />
            );
          }

          if (p.kind === 'line') {
            return (
              <line
                key={index}
                {...commonProps}
                x1={p.x1}
                y1={p.y1}
                x2={p.x2}
                y2={p.y2}
                stroke={p.stroke}
                strokeWidth={p.strokeWidth}
                strokeDasharray={p.strokeDasharray}
                vectorEffect="non-scaling-stroke"
              />
            );
          }

          if (p.kind === 'path') {
            const pathFill =
              p.fill && p.fill !== 'none' && p.fill !== 'transparent' && p.fill !== 'undefined'
                ? p.fill
                : 'none';
            return (
              <path
                key={index}
                {...commonProps}
                d={p.d}
                fill={pathFill}
                stroke={p.stroke || 'none'}
                strokeWidth={p.strokeWidth || 0}
                strokeDasharray={p.strokeDasharray}
                vectorEffect="non-scaling-stroke"
              />
            );
          }

          if (p.kind === 'ellipse') {
            return (
              <ellipse
                key={index}
                {...commonProps}
                cx={p.cx}
                cy={p.cy}
                rx={p.rx}
                ry={p.ry}
                fill={p.fill || 'none'}
                stroke={p.stroke || 'none'}
                strokeWidth={p.strokeWidth || 0}
                strokeDasharray={p.strokeDasharray}
                opacity={p.opacity}
                vectorEffect="non-scaling-stroke"
              />
            );
          }

          if (p.kind === 'image') {
            const url = resolveAssetId(p.assetId);
            const isMissing = p.assetId !== '__placeholder__' && !url;

            return (
              <g key={index} {...commonProps} opacity={p.opacity}>
                {isMissing || p.assetId === '__placeholder__' ? (
                  <>
                    <rect
                      x={p.x}
                      y={p.y}
                      width={p.width}
                      height={p.height}
                      fill="var(--color-surface-muted)"
                      stroke="var(--color-border)"
                      strokeWidth={0.5}
                      strokeDasharray="4 4"
                    />
                    <text
                      x={p.x + p.width / 2}
                      y={p.y + p.height / 2 + 1}
                      fontSize="3"
                      fill="var(--color-text-muted)"
                      textAnchor="middle"
                      fontFamily="sans-serif"
                    >
                      {isMissing ? i18n.image.missing : '...'}
                    </text>
                  </>
                ) : (
                  <image
                    href={url}
                    x={p.x}
                    y={p.y}
                    width={p.width}
                    height={p.height}
                    preserveAspectRatio={
                      p.fit === 'stretch'
                        ? 'none'
                        : p.fit === 'cover'
                        ? 'xMidYMid slice'
                        : 'xMidYMid meet'
                    }
                    style={{
                      transform: p.flipH ? `scaleX(-1)` : undefined,
                      transformOrigin: `${p.x + p.width / 2} ${p.y + p.height / 2}`,
                    }}
                  />
                )}
              </g>
            );
          }

          if (p.kind === 'text') {
            const isPageNumber = p.source === 'page-number';
            const textContent = p.caps ? p.text.toUpperCase() : p.text;
            return (
              <text
                key={index}
                {...commonProps}
                data-testid={isPageNumber ? `page-number-${index}` : `text-primitive-${currentTextIdx}`}
                x={p.x}
                y={p.y}
                fontSize={p.fontSizePt * (25.4 / 72)}
                fill={p.color}
                fontFamily={FONT_MAP[p.fontFamily] || 'sans-serif'}
                fontWeight={p.bold ? 'bold' : 'normal'}
                fontStyle={p.italic ? 'italic' : 'normal'}
                textDecoration={p.underline ? 'underline' : 'none'}
                className={isPageNumber ? 'pointer-events-none select-none' : 'cursor-move select-none'}
              >
                {textContent}
              </text>
            );
          }

          return null;
        });
        })()}

        {/* Guides overlay inside SVG */}
        {showGuides && (
          <>
            {/* Trim boundary */}
            <rect
              x={0}
              y={0}
              width={widthMm}
              height={heightMm}
              fill="none"
              stroke="var(--color-guide-trim)"
              strokeWidth={0.25}
              vectorEffect="non-scaling-stroke"
            />
            {/* Bleed line (Red dashed) */}
            <rect
              x={-bleedMm}
              y={-bleedMm}
              width={widthMm + 2 * bleedMm}
              height={heightMm + 2 * bleedMm}
              fill="none"
              stroke="var(--color-guide-bleed)"
              strokeWidth={0.25}
              strokeDasharray="2 2"
              vectorEffect="non-scaling-stroke"
            />
            {/* Safe margin boundary (Blue dashed) */}
            <rect
              x={margins.leftMm}
              y={margins.topMm}
              width={widthMm - (margins.leftMm + margins.rightMm)}
              height={heightMm - (margins.topMm + margins.bottomMm)}
              fill="none"
              stroke="var(--color-guide-margin)"
              strokeWidth={0.25}
              strokeDasharray="2 2"
              vectorEffect="non-scaling-stroke"
            />
            {/* Cover Specific Guides (Spine panels and Barcode zone) */}
            {isCover && coverGeom && (
              <>
                {/* Back cover / Spine boundary */}
                <line
                  x1={coverGeom.spineX}
                  y1={-bleedMm}
                  x2={coverGeom.spineX}
                  y2={heightMm + bleedMm}
                  stroke="var(--color-guide-trim)"
                  strokeWidth={0.3}
                  strokeDasharray="4 2"
                  vectorEffect="non-scaling-stroke"
                />
                {/* Spine / Front cover boundary */}
                <line
                  x1={coverGeom.frontX}
                  y1={-bleedMm}
                  x2={coverGeom.frontX}
                  y2={heightMm + bleedMm}
                  stroke="var(--color-guide-trim)"
                  strokeWidth={0.3}
                  strokeDasharray="4 2"
                  vectorEffect="non-scaling-stroke"
                />
                {/* Barcode area */}
                <rect
                  data-testid="cover-guide-barcode"
                  x={coverGeom.barcodeRect.x}
                  y={coverGeom.barcodeRect.y}
                  width={coverGeom.barcodeRect.w}
                  height={coverGeom.barcodeRect.h}
                  fill="#f59e0b10"
                  stroke="#f59e0b"
                  strokeWidth={0.35}
                  strokeDasharray="2 2"
                  vectorEffect="non-scaling-stroke"
                />
                <text
                  x={coverGeom.barcodeRect.x + coverGeom.barcodeRect.w / 2}
                  y={coverGeom.barcodeRect.y + coverGeom.barcodeRect.h / 2}
                  fontSize="2.5"
                  fill="#b45309"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontFamily="sans-serif"
                  pointerEvents="none"
                >
                  Barcode KDP
                </text>
              </>
            )}
          </>
        )}

        {/* Workspace Snap-to-Grid Overlay */}
        {snapToGrid && gridSizeMm > 0 && (
          <g data-testid="canvas-grid-overlay" data-grid-size={gridSizeMm} pointerEvents="none">
            <defs>
              <pattern
                id={gridPatternId}
                width={gridSizeMm * 2}
                height={gridSizeMm * 2}
                patternUnits="userSpaceOnUse"
              >
                <path
                  d={`M ${gridSizeMm} 0 L ${gridSizeMm} ${gridSizeMm * 2} M 0 ${gridSizeMm} L ${gridSizeMm * 2} ${gridSizeMm}`}
                  fill="none"
                  stroke="var(--color-guide-grid-line)"
                  strokeWidth={0.18}
                />
                <path
                  d={`M ${gridSizeMm * 2} 0 L 0 0 0 ${gridSizeMm * 2}`}
                  fill="none"
                  stroke="var(--color-guide-grid-major)"
                  strokeWidth={0.3}
                />
              </pattern>
            </defs>
            <rect
              x={0}
              y={0}
              width={widthMm}
              height={heightMm}
              fill={`url(#${gridPatternId})`}
            />
          </g>
        )}

        {/* Snap Guides (Smart Align & Snap-to-Grid) */}
        {snapGuides.map((guide, idx) => {
          const isGridGuide = guide.kind === 'grid';
          const stroke = isGridGuide ? 'var(--color-guide-grid)' : 'var(--color-guide-smart)';
          const defaultEnd = guide.orientation === 'v' ? heightMm + bleedMm : widthMm + bleedMm;
          const start = guide.spanStart ?? -bleedMm;
          const end = guide.spanEnd ?? defaultEnd;
          return (
            <line
              key={`snap-${guide.orientation}-${guide.pos}-${idx}`}
              data-testid={`snap-guide-${guide.kind ?? 'smart'}`}
              x1={guide.orientation === 'v' ? guide.pos : start}
              y1={guide.orientation === 'h' ? guide.pos : start}
              x2={guide.orientation === 'v' ? guide.pos : end}
              y2={guide.orientation === 'h' ? guide.pos : end}
              stroke={stroke}
              strokeWidth={isGridGuide ? 0.45 : 0.65}
              strokeDasharray={isGridGuide ? '2 2' : '4 2'}
              vectorEffect="non-scaling-stroke"
              pointerEvents="none"
            />
          );
        })}

        {/* Selection Bounding Box & Handles Overlay */}
        <SelectionOverlay
          selectedElements={selectedElements}
          zoom={zoom}
          dragOffset={dragOffset}
          previewBox={previewBox}
          previewRotation={previewRotation}
          onResizeHandleMouseDown={handleResizeStart}
          onRotateHandleMouseDown={handleRotateStart}
        />

        {/* Marquee selection box overlay */}
        {marquee && (
          <rect
            data-testid="marquee-box"
            x={Math.min(marquee.startX, marquee.currentX)}
            y={Math.min(marquee.startY, marquee.currentY)}
            width={Math.abs(marquee.currentX - marquee.startX)}
            height={Math.abs(marquee.currentY - marquee.startY)}
            fill="var(--color-primary)"
            fillOpacity={0.12}
            stroke="var(--color-primary)"
            strokeWidth={1}
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
            pointerEvents="none"
          />
        )}
      </svg>

      {/* Empty page hint overlay */}
      {isEmpty && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-[var(--z-rail)]">
          <div className="bg-[var(--color-surface-raised)] text-[var(--color-text)] border border-[var(--color-border)] text-[var(--text-xs)] px-3 py-2 rounded-[var(--radius-md)] shadow-[var(--shadow-md)]">
            {i18n.canvas.emptyHint}
          </div>
        </div>
      )}
    </div>
  );
}

export default PageSvg;
