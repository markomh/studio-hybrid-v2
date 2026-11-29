import React from 'react';
import {
  Element,
  getSelectionBounds,
  getElementDefinition,
  BoxMm,
  ResizeHandle,
} from '@studio-hybrid/core';

export const RESIZE_HANDLES: ResizeHandle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

export interface SelectionOverlayProps {
  selectedElements: Element[];
  zoom?: number;
  dragOffset?: { dx: number; dy: number } | null;
  previewBox?: BoxMm | null;
  previewRotation?: number | null;
  onResizeHandleMouseDown?: (handle: ResizeHandle, e: React.MouseEvent) => void;
  onRotateHandleMouseDown?: (e: React.MouseEvent) => void;
}

export function SelectionOverlay({
  selectedElements,
  zoom = 1,
  dragOffset,
  previewBox,
  previewRotation,
  onResizeHandleMouseDown,
  onRotateHandleMouseDown,
}: SelectionOverlayProps) {
  if (selectedElements.length === 0) {
    return (
      <div role="status" aria-live="polite" className="sr-only" data-testid="selection-status">
        0 objek dipilih
      </div>
    );
  }

  const dx = dragOffset?.dx || 0;
  const dy = dragOffset?.dy || 0;

  const isSingle = selectedElements.length === 1;
  const singleEl = isSingle ? selectedElements[0] : null;
  const isLocked = Boolean(singleEl?.locked);

  // Single element selection maintains native rotation
  let box: { x: number; y: number; w: number; h: number; rotation: number };

  if (previewBox) {
    box = {
      x: previewBox.x,
      y: previewBox.y,
      w: previewBox.w,
      h: previewBox.h,
      rotation: previewRotation !== null && previewRotation !== undefined
        ? previewRotation
        : (previewBox.rotation ?? singleEl?.rotation ?? 0),
    };
  } else if (isSingle && singleEl) {
    box = {
      x: singleEl.x + dx,
      y: singleEl.y + dy,
      w: singleEl.w,
      h: singleEl.h,
      rotation: previewRotation !== null && previewRotation !== undefined
        ? previewRotation
        : (singleEl.rotation || 0),
    };
  } else {
    // Multi-element selection: unified axis-aligned bounding box of all elements
    const bounds = getSelectionBounds(selectedElements);
    if (!bounds) return null;
    box = {
      x: bounds.x + dx,
      y: bounds.y + dy,
      w: bounds.w,
      h: bounds.h,
      rotation: 0,
    };
  }

  // Capability check via registry (Invariant I-3: no type branching)
  const def = singleEl ? getElementDefinition(singleEl) : undefined;
  const canRotate = Boolean(def?.capabilities?.rotate);

  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const transform = box.rotation ? `rotate(${box.rotation} ${cx} ${cy})` : undefined;

  const wStr = Number(box.w.toFixed(1));
  const hStr = Number(box.h.toFixed(1));
  const labelText = `${wStr} × ${hStr} mm`;
  const labelWidthMm = Math.max(16, labelText.length * 1.5 + 4);
  const labelHeightMm = 4;
  const labelY = box.y + box.h + 2;

  const statusText = `${selectedElements.length} objek dipilih`;

  // Handle dimensions: 8px visual, >= 24px touch target at any zoom
  const z = zoom > 0 ? zoom : 1;
  const pxPerMm = (96 / 25.4) * z;
  const touchSizeMm = 24 / pxPerMm; // Screen touch area is exactly >= 24px
  const visualSizeMm = 8 / pxPerMm; // Screen visual size is exactly 8px
  const stemLengthMm = Math.max(5, 20 / pxPerMm);

  const handleDefs: Array<{
    id: ResizeHandle;
    x: number;
    y: number;
    cursor: string;
  }> = [
    { id: 'nw', x: box.x, y: box.y, cursor: 'nwse-resize' },
    { id: 'n', x: box.x + box.w / 2, y: box.y, cursor: 'ns-resize' },
    { id: 'ne', x: box.x + box.w, y: box.y, cursor: 'nesw-resize' },
    { id: 'e', x: box.x + box.w, y: box.y + box.h / 2, cursor: 'ew-resize' },
    { id: 'se', x: box.x + box.w, y: box.y + box.h, cursor: 'nwse-resize' },
    { id: 's', x: box.x + box.w / 2, y: box.y + box.h, cursor: 'ns-resize' },
    { id: 'sw', x: box.x, y: box.y + box.h, cursor: 'nesw-resize' },
    { id: 'w', x: box.x, y: box.y + box.h / 2, cursor: 'ew-resize' },
  ];

  const rx = box.x + box.w / 2;
  const ry = box.y - stemLengthMm;
  const rotDeg = Math.round(box.rotation);
  const rotLabelWidthMm = 14;
  const rotLabelHeightMm = 4;

  return (
    <>
      <g data-testid="selection-overlay" data-zoom={zoom} className="select-none">
        {/* Selection bounding box with non-scaling stroke */}
        <rect
          data-testid="selection-box"
          x={box.x}
          y={box.y}
          width={box.w}
          height={box.h}
          fill="none"
          stroke="var(--color-primary)"
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
          transform={transform}
          className="pointer-events-none"
        />

        {/* Dimension label "W × H mm" */}
        <g data-testid="selection-dimension-label" transform={transform} className="pointer-events-none">
          <rect
            x={cx - labelWidthMm / 2}
            y={labelY}
            width={labelWidthMm}
            height={labelHeightMm}
            rx={0.8}
            fill="var(--color-surface)"
            stroke="var(--color-primary)"
            strokeWidth={0.5}
            vectorEffect="non-scaling-stroke"
            opacity={0.95}
          />
          <text
            x={cx}
            y={labelY + labelHeightMm / 2 + 0.2}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="2.2mm"
            fill="var(--color-text)"
            fontFamily="var(--font-mono)"
            fontWeight="bold"
          >
            {labelText}
          </text>
        </g>

        {/* Transform handles (8 resize handles + 1 rotation handle) for single unlocked element */}
        {isSingle && !isLocked && (
          <g data-testid="transform-handles" transform={transform} className="pointer-events-auto">
            {/* 8 Resize Handles */}
            {handleDefs.map((h) => (
              <g
                key={h.id}
                data-testid={`handle-${h.id}`}
                data-handle={h.id}
                data-touch-size="24"
                data-touch-width="24"
                data-touch-height="24"
                width={touchSizeMm}
                height={touchSizeMm}
                style={{ cursor: h.cursor }}
                onMouseDown={(e) => onResizeHandleMouseDown?.(h.id, e)}
              >
                {/* Touch target (>= 24x24 px at all zooms) */}
                <rect
                  data-testid={`handle-${h.id}-hit`}
                  data-testid-touch={`handle-${h.id}-touch`}
                  x={h.x - touchSizeMm / 2}
                  y={h.y - touchSizeMm / 2}
                  width={touchSizeMm}
                  height={touchSizeMm}
                  fill="transparent"
                  data-touch-size-px={24}
                  style={{ minWidth: 24, minHeight: 24 }}
                />
                {/* Visual handle (8x8 px) */}
                <rect
                  data-testid={`handle-${h.id}-visual`}
                  x={h.x - visualSizeMm / 2}
                  y={h.y - visualSizeMm / 2}
                  width={visualSizeMm}
                  height={visualSizeMm}
                  fill="var(--color-surface)"
                  stroke="var(--color-primary)"
                  strokeWidth={1.5}
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            ))}

            {/* Rotation Handle & Degree Label only when capabilities.rotate is true */}
            {canRotate && (
              <>
                {/* Stem line connecting top-center to rotation handle */}
                <line
                  data-testid="rotation-stem"
                  x1={box.x + box.w / 2}
                  y1={box.y}
                  x2={rx}
                  y2={ry}
                  stroke="var(--color-primary)"
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                  className="pointer-events-none"
                />

                {/* Rotation Handle */}
                <g
                  data-testid="handle-rotate"
                  data-handle="rotate"
                  data-touch-size="24"
                  data-touch-width="24"
                  data-touch-height="24"
                  width={touchSizeMm}
                  height={touchSizeMm}
                  style={{ cursor: 'grab' }}
                  onMouseDown={(e) => onRotateHandleMouseDown?.(e)}
                >
                  <circle
                    data-testid="handle-rotate-hit"
                    data-testid-touch="handle-rotate-touch"
                    cx={rx}
                    cy={ry}
                    r={touchSizeMm / 2}
                    fill="transparent"
                    data-touch-size-px={24}
                    style={{ minWidth: 24, minHeight: 24 }}
                  />
                  <circle
                    data-testid="handle-rotate-visual"
                    cx={rx}
                    cy={ry}
                    r={visualSizeMm / 2}
                    fill="var(--color-surface)"
                    stroke="var(--color-primary)"
                    strokeWidth={1.5}
                    vectorEffect="non-scaling-stroke"
                  />
                </g>

                {/* Degree Label */}
                <g data-testid="rotation-label" data-rotation={rotDeg} className="pointer-events-none">
                  <rect
                    x={rx - rotLabelWidthMm / 2}
                    y={ry - visualSizeMm / 2 - rotLabelHeightMm - 1.5}
                    width={rotLabelWidthMm}
                    height={rotLabelHeightMm}
                    rx={0.8}
                    fill="var(--color-surface)"
                    stroke="var(--color-primary)"
                    strokeWidth={0.5}
                    vectorEffect="non-scaling-stroke"
                    opacity={0.95}
                  />
                  <text
                    x={rx}
                    y={ry - visualSizeMm / 2 - rotLabelHeightMm / 2 - 1.3}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="2.2mm"
                    fill="var(--color-text)"
                    fontFamily="var(--font-mono)"
                    fontWeight="bold"
                  >
                    {`${rotDeg}°`}
                  </text>
                </g>
              </>
            )}
          </g>
        )}
      </g>

      {/* Accessible live status region */}
      <div role="status" aria-live="polite" className="sr-only" data-testid="selection-status">
        {statusText}
      </div>
    </>
  );
}

export default SelectionOverlay;
