import React, { useState } from 'react';
import { PageBorder, layoutBorder, LayoutPrimitive } from '@studio-hybrid/core';
import { i18n } from '../../i18n';
import { useDocumentStore } from '../../store/documentStore';

export interface FrameTabProps {
  activePageId: string;
}

const BORDER_STYLES: { id: PageBorder; labelKey: keyof typeof i18n.borders }[] = [
  { id: 'none', labelKey: 'none' },
  { id: 'simple', labelKey: 'simple' },
  { id: 'double', labelKey: 'double' },
  { id: 'rounded', labelKey: 'rounded' },
  { id: 'dots', labelKey: 'dots' },
];

// Miniature dimension for thumbnail preview
const THUMB_W = 60;
const THUMB_H = 80;
const THUMB_MARGINS = { topMm: 6, bottomMm: 6, leftMm: 6, rightMm: 6 };

export function FrameTab({ activePageId }: FrameTabProps) {
  const document = useDocumentStore((state) => state.document);
  const setPageBorder = useDocumentStore((state) => state.setPageBorder);
  const setAllPagesBorder = useDocumentStore((state) => state.setAllPagesBorder);

  const [applyToAll, setApplyToAll] = useState(false);

  const activePage = document.pages.find((p) => p.id === activePageId);
  const currentBorder: PageBorder = activePage?.border || 'none';

  const handleSelectBorder = (style: PageBorder) => {
    if (applyToAll) {
      setAllPagesBorder(style);
    } else {
      setPageBorder(activePageId, style);
    }
  };

  return (
    <div className="space-y-4" data-testid="frame-tab-content">
      {/* Apply to All Pages Checkbox */}
      <div className="flex items-center space-x-2 px-1">
        <input
          type="checkbox"
          id="frame-apply-all"
          data-testid="frame-apply-all-checkbox"
          checked={applyToAll}
          onChange={(e) => setApplyToAll(e.target.checked)}
          className="rounded-[var(--radius-sm)] border-[var(--color-border-muted)] text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
        />
        <label
          htmlFor="frame-apply-all"
          className="text-[var(--text-xs)] font-bold tracking-wider uppercase text-[var(--color-text-muted)] cursor-pointer select-none"
        >
          {i18n.borders.applyToAll}
        </label>
      </div>

      {/* Grid of Border Styles */}
      <div className="grid grid-cols-2 gap-3">
        {BORDER_STYLES.map(({ id, labelKey }) => {
          const isActive = currentBorder === id;
          const label = i18n.borders[labelKey];

          // Compute primitives directly from core layoutBorder (I-6)
          const primitives: LayoutPrimitive[] = layoutBorder(id, THUMB_W, THUMB_H, THUMB_MARGINS);

          return (
            <button
              key={id}
              type="button"
              data-testid={`frame-option-${id}`}
              onClick={() => handleSelectBorder(id)}
              className={`flex flex-col items-center p-2 rounded-[var(--radius-lg)] border text-left transition duration-[var(--transition-fast)] ${
                isActive
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary-surface)] shadow-[var(--shadow-sm)]'
                  : 'border-[var(--color-border-muted)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-muted)] hover:border-[var(--color-primary)]'
              }`}
            >
              {/* Thumbnail Container */}
              <div className="w-full aspect-[3/4] bg-[var(--color-surface-raised)] border border-[var(--color-border-muted)] rounded-[var(--radius-sm)] overflow-hidden flex items-center justify-center p-1.5 mb-2 shadow-[var(--shadow-inner)]">
                <svg
                  viewBox={`0 0 ${THUMB_W} ${THUMB_H}`}
                  className="w-full h-full"
                  data-testid={`frame-thumb-${id}`}
                >
                  {/* Subtle safe margin outline */}
                  <rect
                    x={THUMB_MARGINS.leftMm}
                    y={THUMB_MARGINS.topMm}
                    width={THUMB_W - THUMB_MARGINS.leftMm - THUMB_MARGINS.rightMm}
                    height={THUMB_H - THUMB_MARGINS.topMm - THUMB_MARGINS.bottomMm}
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth={0.5}
                    strokeDasharray="2 2"
                  />

                  {/* Render primitives from layout */}
                  {primitives.map((p, idx) => {
                    if (p.kind === 'rect') {
                      return (
                        <rect
                          key={idx}
                          x={p.x}
                          y={p.y}
                          width={p.width}
                          height={p.height}
                          rx={p.rx}
                          ry={p.ry}
                          fill={p.fill || 'none'}
                          stroke={p.stroke || '#000000'}
                          strokeWidth={p.strokeWidth || 0.5}
                          strokeDasharray={p.strokeDasharray}
                        />
                      );
                    }
                    return null;
                  })}
                </svg>
              </div>

              {/* Border Title */}
              <span className={`text-[var(--text-xs)] font-medium text-center ${isActive ? 'text-[var(--color-primary)] font-bold' : 'text-[var(--color-text)]'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
