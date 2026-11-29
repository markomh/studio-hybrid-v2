import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  getElementDefinition,
  deriveSeed,
  PropertyField,
  Element,
  Document,
  AlignDirection,
  AlignTarget,
  DistributeAxis,
} from '@studio-hybrid/core';
import { Icon } from '../ui/Icon';
import {
  Lock,
  Unlock,
  Copy,
  Trash2,
  MoreHorizontal,
  FlipHorizontal,
  Sparkles,
  ArrowUpToLine,
  ArrowUp,
  ArrowDown,
  ArrowDownToLine,
  Group,
  Ungroup,
  Eye,
  Bold,
  Italic,
  Underline,
  Type,
  ArrowUpRight,
  MoveLeft,
  LayoutGrid,
} from 'lucide-react';
import { i18n, t } from '../i18n';
import { useDocumentStore } from '../store/documentStore';
import { PositionControls } from './PositionControls';

export interface FloatingToolbarProps {
  selectedElementId?: string | null;
  selectedIds?: string[];
  activePageId?: string;
  document?: Document;
  element?: Element;
  zoom?: number;
  onLock?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

/**
 * FloatingToolbar: Capability and schema-driven toolbar positioned over canvas.
 * - Contents determined purely by registry (no type branching per Invariant I-3)
 * - Maximum 6 type-specific controls
 * - Universal capsule: Lock/Unlock, Duplicate, Layer Order (•••), Delete
 * - Fixed size across zoom levels, flips below if overflowing top, clamped inside viewport
 * - Closes ••• menu on Escape
 */
export function FloatingToolbar({
  selectedElementId,
  selectedIds: propSelectedIds,
  activePageId,
  document: propDocument,
  element: propElement,
  zoom,
  onLock,
  onDuplicate,
  onDelete,
}: FloatingToolbarProps) {
  const selectedIds = useMemo(() => {
    if (propSelectedIds && propSelectedIds.length > 0) return propSelectedIds;
    return selectedElementId ? [selectedElementId] : [];
  }, [propSelectedIds, selectedElementId]);
  const hookDoc = useDocumentStore((state) => state.document);
  const currentDoc =
    propDocument ||
    (typeof window === 'undefined' ? useDocumentStore.getState().document : hookDoc);

  const toggleLock = useDocumentStore((state) => state.toggleLock);
  const duplicateElement = useDocumentStore((state) => state.duplicateElement);
  const reorderElement = useDocumentStore((state) => state.reorderElement);
  const deleteElement = useDocumentStore((state) => state.deleteElement);
  const updateElement = useDocumentStore((state) => state.updateElement);
  const groupElements = useDocumentStore((state) => state.groupElements);
  const ungroupElement = useDocumentStore((state) => state.ungroupElement);
  const alignSelection = useDocumentStore((state) => state.alignSelection);
  const distributeSelection = useDocumentStore((state) => state.distributeSelection);

  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isPositionOpen, setIsPositionOpen] = useState(false);
  const [singleAlignTarget, setSingleAlignTarget] = useState<'safe-margin' | 'page'>('safe-margin');
  const [multiAlignTarget, setMultiAlignTarget] = useState<AlignTarget>('selection');
  const [pos, setPos] = useState<{
    top: number;
    left: number;
    popoverAlign: 'left' | 'center' | 'right';
  } | null>(null);

  const primarySelectedId = selectedElementId || selectedIds[0] || null;

  // Locate the primary element and its page (including cover page and group children)
  const selectionInfo = useMemo(() => {
    if (propElement) {
      return { element: propElement, pageId: activePageId || 'page-1' };
    }
    if (!primarySelectedId) return null;

    const findOnPage = (page: Document['pages'][number]) => {
      const el = page.elements.find((e) => e.id === primarySelectedId);
      if (el) return el;
      for (const candidate of page.elements) {
        if ('children' in candidate && Array.isArray(candidate.children)) {
          const child = candidate.children.find((c) => c.id === primarySelectedId);
          if (child) return child;
        }
      }
      return undefined;
    };

    if (activePageId) {
      const activePage =
        currentDoc.cover && (activePageId === 'cover' || activePageId === currentDoc.cover.page.id)
          ? currentDoc.cover.page
          : currentDoc.pages.find((p) => p.id === activePageId);
      if (activePage) {
        const found = findOnPage(activePage);
        if (found) return { element: found, pageId: activePage.id };
      }
    }

    const allPages = currentDoc.cover
      ? [...currentDoc.pages, currentDoc.cover.page]
      : currentDoc.pages;
    for (const page of allPages) {
      const found = findOnPage(page);
      if (found) return { element: found, pageId: page.id };
    }
    return null;
  }, [propElement, currentDoc.pages, currentDoc.cover, primarySelectedId, activePageId]);

  const definition = useMemo(() => {
    if (!selectionInfo || selectedIds.length > 1) return undefined;
    return getElementDefinition(selectionInfo.element);
  }, [selectionInfo, selectedIds.length]);

  const isLocked = Boolean(selectionInfo?.element.locked);
  const activeAlignTarget: AlignTarget = selectedIds.length >= 2 ? multiAlignTarget : singleAlignTarget;

  // Position calculation: coordinates in screen/viewport space
  useEffect(() => {
    if (!primarySelectedId || !selectionInfo) {
      setPos(null);
      return;
    }

    const updatePosition = () => {
      const doc = typeof window !== 'undefined' ? window.document : null;
      const workspace = doc ? doc.querySelector('[data-testid="shell-canvas-workspace"]') : null;
      const elementDom = doc ? doc.querySelector(`[data-element-id="${primarySelectedId}"]`) : null;
      const toolbar = toolbarRef.current;

      if (!workspace || !toolbar) {
        setPos({ top: 16, left: 200, popoverAlign: 'center' });
        return;
      }

      const workspaceRect = workspace.getBoundingClientRect();
      const toolbarRect = toolbar.getBoundingClientRect();

      let targetRect: { top: number; bottom: number; left: number; right: number; width: number; height: number };

      if (elementDom) {
        targetRect = elementDom.getBoundingClientRect();
      } else {
        const lookupIds = new Set<string>(selectedIds);
        if ('children' in selectionInfo.element && Array.isArray(selectionInfo.element.children)) {
          const collect = (els: Element[]) => {
            for (const c of els) {
              lookupIds.add(c.id);
              if ('children' in c && Array.isArray(c.children)) {
                collect(c.children);
              }
            }
          };
          collect(selectionInfo.element.children);
        }

        const childRects: DOMRect[] = [];
        if (doc) {
          for (const id of lookupIds) {
            const nodes = doc.querySelectorAll(`[data-element-id="${id}"]`);
            nodes.forEach((n) => {
              const r = n.getBoundingClientRect();
              if (r.width > 0 || r.height > 0) {
                childRects.push(r);
              }
            });
          }
        }

        if (childRects.length > 0) {
          const minLeft = Math.min(...childRects.map((r) => r.left));
          const minTop = Math.min(...childRects.map((r) => r.top));
          const maxRight = Math.max(...childRects.map((r) => r.right));
          const maxBottom = Math.max(...childRects.map((r) => r.bottom));
          targetRect = {
            top: minTop,
            bottom: maxBottom,
            left: minLeft,
            right: maxRight,
            width: maxRight - minLeft,
            height: maxBottom - minTop,
          };
        } else {
          targetRect = {
            top: workspaceRect.top + 60,
            bottom: workspaceRect.top + 100,
            left: workspaceRect.left + workspaceRect.width / 2 - 50,
            right: workspaceRect.left + workspaceRect.width / 2 + 50,
            width: 100,
            height: 40,
          };
        }
      }

      const GAP = 8;
      const elTopRel = targetRect.top - workspaceRect.top + workspace.scrollTop;
      const elBottomRel = targetRect.bottom - workspaceRect.top + workspace.scrollTop;
      const elCenterRel = targetRect.left - workspaceRect.left + workspace.scrollLeft + targetRect.width / 2;

      // Default: above selection
      let top = elTopRel - toolbarRect.height - GAP;

      // Flip below if it overflows above workspace
      if (top < workspace.scrollTop + GAP) {
        top = elBottomRel + GAP;
      }

      // Clamp inside workspace viewport
      const minTop = workspace.scrollTop + GAP;
      const maxTop = Math.max(minTop, workspace.scrollTop + workspaceRect.height - toolbarRect.height - GAP);
      top = Math.max(minTop, Math.min(top, maxTop));

      let left = elCenterRel - toolbarRect.width / 2;
      const minLeft = workspace.scrollLeft + GAP;
      const maxLeft = Math.max(minLeft, workspace.scrollLeft + workspaceRect.width - toolbarRect.width - GAP);
      left = Math.max(minLeft, Math.min(left, maxLeft));

      const leftClearance = left - workspace.scrollLeft;
      const rightClearance = workspace.scrollLeft + workspaceRect.width - (left + toolbarRect.width);
      const popoverAlign: 'left' | 'center' | 'right' =
        leftClearance < 120 && rightClearance >= leftClearance
          ? 'left'
          : rightClearance < 120
            ? 'right'
            : 'center';

      setPos({ top: Math.round(top), left: Math.round(left), popoverAlign });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    const workspace = window.document.querySelector('[data-testid="shell-canvas-workspace"]');
    workspace?.addEventListener('scroll', updatePosition);

    return () => {
      window.removeEventListener('resize', updatePosition);
      workspace?.removeEventListener('scroll', updatePosition);
    };
  }, [
    primarySelectedId,
    selectedIds,
    selectionInfo,
    currentDoc.pages,
    currentDoc.cover,
    zoom,
  ]);

  // Keyboard navigation: Close open menus on Escape
  useEffect(() => {
    if (!isMenuOpen && !isPositionOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMenuOpen(false);
        setIsPositionOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen, isPositionOpen]);

  // Click outside to close menus
  useEffect(() => {
    if (!isMenuOpen && !isPositionOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
        setIsPositionOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [isMenuOpen, isPositionOpen]);

  // Handlers for universal actions
  const handleToggleLock = () => {
    if (onLock) {
      onLock();
      return;
    }
    if (selectedIds.length > 1) {
      toggleLock(selectedIds);
    } else if (selectionInfo) {
      toggleLock(selectionInfo.element.id);
    }
  };

  const handleDuplicate = () => {
    if (onDuplicate) {
      onDuplicate();
      return;
    }
    if (selectionInfo && !isLocked) {
      duplicateElement(selectionInfo.pageId, selectionInfo.element.id);
    }
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete();
      return;
    }
    if (selectionInfo && !isLocked) {
      deleteElement(selectionInfo.pageId, selectionInfo.element.id);
    }
  };

  const handleReorder = (direction: 'front' | 'forward' | 'backward' | 'back') => {
    if (selectionInfo && !isLocked) {
      reorderElement(selectionInfo.pageId, selectionInfo.element.id, direction);
      setIsMenuOpen(false);
    }
  };

  const handleAlign = (direction: AlignDirection) => {
    const pageId = selectionInfo?.pageId || activePageId;
    if (pageId) {
      alignSelection(pageId, direction, activeAlignTarget);
    }
  };

  const handleDistribute = (axis: DistributeAxis) => {
    const pageId = selectionInfo?.pageId || activePageId;
    if (pageId) {
      distributeSelection(pageId, axis);
    }
  };

  const handleAlignTargetChange = (nextTarget: AlignTarget) => {
    if (selectedIds.length >= 2) {
      setMultiAlignTarget(nextTarget);
    } else if (nextTarget === 'safe-margin' || nextTarget === 'page') {
      setSingleAlignTarget(nextTarget);
    }
  };

  // Grouping handlers
  const activeGroupPage = useMemo(() => {
    if (
      currentDoc.cover &&
      (activePageId === 'cover' || activePageId === currentDoc.cover.page.id)
    ) {
      return currentDoc.cover.page;
    }
    return currentDoc.pages.find((p) => p.id === activePageId);
  }, [currentDoc.pages, currentDoc.cover, activePageId]);

  const canGroup = useMemo(() => {
    if (selectedIds.length < 2) return false;
    if (!activeGroupPage) return false;
    const selectedElements = activeGroupPage.elements.filter((el) => selectedIds.includes(el.id));
    return (
      selectedElements.length === selectedIds.length &&
      !selectedElements.some((el) => {
        const def = getElementDefinition(el);
        return el.locked || (def && def.capabilities.isGroup);
      })
    );
  }, [selectedIds, activeGroupPage]);

  const canUngroup = useMemo(() => {
    if (selectedIds.length !== 1) return false;
    const el = activeGroupPage?.elements.find((e) => e.id === selectedIds[0]);
    if (!el) return false;
    const def = getElementDefinition(el);
    return def && def.capabilities.isGroup && !el.locked;
  }, [selectedIds, activeGroupPage]);

  const handleGroup = () => {
    if (activePageId && canGroup) {
      groupElements(activePageId, selectedIds);
    }
  };

  const handleUngroup = () => {
    if (activePageId && canUngroup) {
      ungroupElement(activePageId, selectedIds[0]);
    }
  };

  // Build type-specific controls: Quick fields + Derived capability controls (max 6)
  const typeSpecificControls = useMemo(() => {
    if (!selectionInfo || !definition) return [];

    const controls: React.ReactNode[] = [];
    const caps = definition.capabilities;

    // 1. Quick fields from propertySchema
    const quickFields: PropertyField[] = definition.propertySchema
      .filter((f) => f.quick !== undefined)
      .sort((a, b) => (a.quick ?? 0) - (b.quick ?? 0));

    for (const field of quickFields) {
      const fieldVal = (selectionInfo.element as Record<string, unknown>)[field.key];
      const fieldLabel = t(field.labelKey);

      if (field.kind === 'select') {
        controls.push(
          <select
            key={`quick-${field.key}`}
            data-testid={`quick-field-${field.key}`}
            data-type-specific="true"
            disabled={isLocked}
            aria-label={fieldLabel}
            title={fieldLabel}
            value={String(fieldVal ?? '')}
            onChange={(e) => {
              updateElement(selectionInfo.pageId, selectionInfo.element.id, {
                [field.key]: e.target.value,
              } as Partial<Element>);
            }}
            className="h-10 px-3 text-[var(--text-sm)] bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] disabled:opacity-40 disabled:pointer-events-none transition duration-[var(--transition-fast)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
          >
            {field.options?.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {t(opt.labelKey)}
              </option>
            ))}
          </select>
        );
      } else if (field.kind === 'color') {
        controls.push(
          <input
            key={`quick-${field.key}`}
            type="color"
            data-testid={`quick-field-${field.key}`}
            data-type-specific="true"
            disabled={isLocked}
            aria-label={fieldLabel}
            title={fieldLabel}
            value={String(fieldVal ?? '#000000')}
            onChange={(e) => {
              updateElement(selectionInfo.pageId, selectionInfo.element.id, {
                [field.key]: e.target.value,
              } as Partial<Element>);
            }}
            className="w-10 h-10 p-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-muted)] cursor-pointer disabled:opacity-40 disabled:pointer-events-none bg-transparent"
          />
        );
      } else if (field.kind === 'switch') {
        const isActive = Boolean(fieldVal);
        controls.push(
          <button
            key={`quick-${field.key}`}
            type="button"
            data-testid={`quick-field-${field.key}`}
            data-type-specific="true"
            disabled={isLocked}
            aria-label={fieldLabel}
            title={fieldLabel}
            onClick={() => {
              updateElement(selectionInfo.pageId, selectionInfo.element.id, {
                [field.key]: !isActive,
              } as Partial<Element>);
            }}
            className={`w-10 h-10 flex items-center justify-center rounded-[var(--radius-md)] border transition duration-[var(--transition-fast)] disabled:opacity-40 disabled:pointer-events-none ${
              isActive
                ? 'bg-[var(--color-primary-surface)] text-[var(--color-primary)] border-[var(--color-primary-border)]'
                : 'bg-[var(--color-surface)] text-[var(--color-text-muted)] border-[var(--color-border-muted)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)]'
            }`}
          >
            {field.icon &&
            {
              Bold,
              Italic,
              Underline,
              Type,
              ArrowUpRight,
              MoveLeft,
            }[field.icon] ? (
              <Icon
                icon={
                  (
                    {
                      Bold,
                      Italic,
                      Underline,
                      Type,
                      ArrowUpRight,
                      MoveLeft,
                    } as Record<string, typeof Bold>
                  )[field.icon]
                }
                size={18}
                label={fieldLabel}
              />
            ) : (
              <span className="text-[var(--text-base)] font-bold">
                {fieldLabel.charAt(0).toUpperCase()}
              </span>
            )}
          </button>
        );
      } else if (field.kind === 'slider' || field.kind === 'number') {
        controls.push(
          <input
            key={`quick-${field.key}`}
            type="number"
            data-testid={`quick-field-${field.key}`}
            data-type-specific="true"
            disabled={isLocked}
            aria-label={fieldLabel}
            title={fieldLabel}
            min={field.min}
            max={field.max}
            step={field.step ?? 1}
            value={Number(fieldVal ?? field.min ?? 0)}
            onChange={(e) => {
              updateElement(selectionInfo.pageId, selectionInfo.element.id, {
                [field.key]: Number(e.target.value),
              } as Partial<Element>);
            }}
            className="w-16 h-10 px-2 text-[var(--text-sm)] text-center bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--color-text)] disabled:opacity-40 disabled:pointer-events-none focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
          />
        );
      } else {
        controls.push(
          <input
            key={`quick-${field.key}`}
            type="text"
            data-testid={`quick-field-${field.key}`}
            data-type-specific="true"
            disabled={isLocked}
            aria-label={fieldLabel}
            title={fieldLabel}
            value={String(fieldVal ?? '')}
            onChange={(e) => {
              updateElement(selectionInfo.pageId, selectionInfo.element.id, {
                [field.key]: e.target.value,
              } as Partial<Element>);
            }}
            className="w-32 h-10 px-3 text-[var(--text-sm)] bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--color-text)] disabled:opacity-40 disabled:pointer-events-none focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
          />
        );
      }
    }

    // 2. Derived capability: flipH
    if (caps.flipH) {
      controls.push(
        <button
          key="cap-flipH"
          type="button"
          data-testid="control-flip-h"
          data-type-specific="true"
          disabled={isLocked}
          aria-label={i18n.toolbar.flipH}
          title={i18n.toolbar.flipH}
          onClick={() => {
            const current = Boolean((selectionInfo.element as Record<string, unknown>).flipH);
            updateElement(selectionInfo.pageId, selectionInfo.element.id, {
              flipH: !current,
            } as Partial<Element>);
          }}
          className="w-10 h-10 flex items-center justify-center rounded-[var(--radius-md)] hover:bg-[var(--color-surface-muted)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] disabled:opacity-40 disabled:pointer-events-none transition duration-[var(--transition-fast)]"
        >
          <Icon icon={FlipHorizontal} size={18} label={i18n.toolbar.flipH} />
        </button>
      );
    }

    // 3. Derived capability: opacity (stepped 25%)
    if (caps.opacity) {
      const currentOpacity = selectionInfo.element.opacity ?? 1;
      controls.push(
        <button
          key="cap-opacity"
          type="button"
          data-testid="control-opacity"
          data-type-specific="true"
          disabled={isLocked}
          aria-label={i18n.toolbar.opacity}
          title={i18n.toolbar.opacity}
          onClick={() => {
            let next = Math.round((currentOpacity - 0.25) * 100) / 100;
            if (next < 0.25) next = 1;
            updateElement(selectionInfo.pageId, selectionInfo.element.id, {
              opacity: next,
            });
          }}
          className="h-10 px-3 flex items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-muted)] hover:bg-[var(--color-surface-muted)] text-[var(--color-text)] disabled:opacity-40 disabled:pointer-events-none transition duration-[var(--transition-fast)]"
        >
          <span className="text-[var(--text-sm)] font-medium leading-none">
            {Math.round(currentOpacity * 100)}%
          </span>
        </button>
      );
    }

    // 4. Derived capability: engine
    if (caps.engine) {
      const engineLabel = caps.engine.label;
      controls.push(
        <button
          key="cap-engine"
          type="button"
          data-testid="control-engine"
          data-type-specific="true"
          disabled={isLocked}
          aria-label={engineLabel}
          title={engineLabel}
          onClick={() => {
            const currentParams = (selectionInfo.element as Record<string, unknown>).params as
              | Record<string, unknown>
              | undefined;
            const currentSeed = Number(
              (selectionInfo.element as Record<string, unknown>).seed ??
              currentParams?.seed ??
              1000
            );
            const nextSeed = deriveSeed(currentSeed + 1, 'reseed');
            updateElement(selectionInfo.pageId, selectionInfo.element.id, {
              seed: nextSeed,
              params: { ...(currentParams || {}), seed: nextSeed },
            } as Partial<Element>);
          }}
          className="h-10 px-3 flex items-center justify-center space-x-2 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] hover:bg-[var(--color-border-muted)] text-[var(--color-text)] disabled:opacity-40 disabled:pointer-events-none transition duration-[var(--transition-fast)]"
        >
          <Icon icon={Sparkles} size={16} label={engineLabel} />
          <span className="text-[var(--text-sm)] font-medium leading-none">{engineLabel}</span>
        </button>
      );
    }

    // 5. Solution key capability: Tampilkan jawaban (F2-12)
    if (caps.solutionKey) {
      const showSolution = Boolean((selectionInfo.element as Record<string, unknown>).showSolution);
      const solutionLabel = showSolution ? 'Sembunyikan jawaban' : 'Tampilkan jawaban';
      controls.push(
        <button
          key="cap-solution-key"
          type="button"
          data-testid="control-solution-key"
          data-type-specific="true"
          disabled={isLocked}
          aria-label={solutionLabel}
          title={solutionLabel}
          onClick={() => {
            updateElement(selectionInfo.pageId, selectionInfo.element.id, {
              showSolution: !showSolution,
            } as Partial<Element>);
          }}
          className={`h-10 px-3 flex items-center justify-center space-x-2 rounded-[var(--radius-md)] border border-[var(--color-border-muted)] transition duration-[var(--transition-fast)] ${
            showSolution
              ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
              : 'bg-[var(--color-surface-muted)] hover:bg-[var(--color-border-muted)] text-[var(--color-text)]'
          } disabled:opacity-40 disabled:pointer-events-none`}
        >
          <Icon icon={Eye} size={16} label={solutionLabel} />
          <span className="text-[var(--text-sm)] font-medium leading-none">
            {solutionLabel}
          </span>
        </button>
      );
    }

    // Guaranteed <= 6 type-specific controls
    return controls.slice(0, 6);
  }, [selectionInfo, definition, isLocked, updateElement]);

  const hasSelection = Boolean(primarySelectedId && selectionInfo);

  const stylePosition: React.CSSProperties = pos
    ? {
        position: 'absolute',
        top: `${pos.top}px`,
        left: `${pos.left}px`,
        display: hasSelection ? 'flex' : 'none',
      }
    : {
        position: 'absolute',
        top: '16px',
        left: '50%',
        transform: 'translateX(-50%)',
        display: hasSelection ? 'flex' : 'none',
      };

  return (
    <div
      ref={toolbarRef}
      data-testid="floating-toolbar"
      role="toolbar"
      aria-label="Floating Toolbar"
      style={stylePosition}
      className="h-12 z-[var(--z-tooltip)] bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-full)] px-3 flex items-center space-x-2 shadow-[var(--shadow-md)] text-[var(--color-text)] select-none whitespace-nowrap"
    >
      {/* Type-Specific Controls (Max 6) */}
      {typeSpecificControls.length > 0 && selectedIds.length <= 1 && (
        <>
          <div className="flex items-center space-x-1">{typeSpecificControls}</div>
          <div className="w-px h-4 bg-[var(--color-border-muted)] mx-0.5" />
        </>
      )}

      {/* Group / Ungroup Actions (5B) */}
      {(canGroup || canUngroup) && (
        <>
          <div className="flex items-center space-x-1">
            {canGroup && (
              <button
                type="button"
                data-testid="toolbar-btn-group"
                onClick={handleGroup}
                aria-label="Grup"
                title="Grup"
                className="h-10 px-3 flex items-center space-x-2 rounded-[var(--radius-md)] hover:bg-[var(--color-surface-muted)] text-[var(--color-text)] transition duration-[var(--transition-fast)]"
              >
                <Icon icon={Group} size={18} label="Grup" />
                <span className="text-[var(--text-sm)] font-medium">Grup</span>
              </button>
            )}
            {canUngroup && (
              <button
                type="button"
                data-testid="toolbar-btn-ungroup"
                onClick={handleUngroup}
                aria-label="Pisahkan"
                title="Pisahkan"
                className="h-10 px-3 flex items-center space-x-2 rounded-[var(--radius-md)] hover:bg-[var(--color-surface-muted)] text-[var(--color-text)] transition duration-[var(--transition-fast)]"
              >
                <Icon icon={Ungroup} size={18} label="Pisahkan" />
                <span className="text-[var(--text-sm)] font-medium">Pisahkan</span>
              </button>
            )}
          </div>
          <div className="w-px h-4 bg-[var(--color-border-muted)] mx-0.5" />
        </>
      )}

      {/* Universal Capsule: Position, Lock/Unlock, Duplicate, Layer Order, Delete */}
      <div className="flex items-center space-x-1">
        {/* Position Popover (Align & Distribute) */}
        <div className="relative">
          <button
            type="button"
            data-testid="toolbar-btn-position"
            onClick={() => {
              setIsPositionOpen((prev) => !prev);
              setIsMenuOpen(false);
            }}
            disabled={!hasSelection || (selectedIds.length <= 1 && isLocked)}
            aria-label={i18n.toolbar.position}
            title={i18n.toolbar.position}
            aria-haspopup="dialog"
            aria-expanded={isPositionOpen}
            className={`h-10 px-2 flex items-center gap-1.5 rounded-[var(--radius-md)] transition duration-[var(--transition-fast)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] disabled:opacity-40 disabled:pointer-events-none ${
              isPositionOpen
                ? 'bg-[var(--color-primary-surface)] text-[var(--color-primary)] border border-[var(--color-primary-border)]'
                : 'hover:bg-[var(--color-surface-muted)] text-[var(--color-text)]'
            }`}
          >
            <Icon icon={LayoutGrid} size={16} label={i18n.toolbar.position} />
            <span className="text-[var(--text-xs)] font-medium">{i18n.toolbar.position}</span>
          </button>

          {isPositionOpen && (
            <div
              data-testid="position-popover"
              role="dialog"
              aria-label={i18n.toolbar.position}
              className={`absolute top-full mt-2 w-60 bg-[var(--color-surface-raised)] border border-[var(--color-border-muted)] rounded-[var(--radius-lg)] shadow-[var(--shadow-lg)] p-3 z-30 ${
                pos?.popoverAlign === 'left'
                  ? 'left-0'
                  : pos?.popoverAlign === 'right'
                    ? 'right-0'
                    : 'left-1/2 -translate-x-1/2'
              }`}
            >
              <PositionControls
                selectedCount={selectedIds.length || (hasSelection ? 1 : 0)}
                disabled={selectedIds.length <= 1 && isLocked}
                target={activeAlignTarget}
                onTargetChange={handleAlignTargetChange}
                onAlign={handleAlign}
                onDistribute={handleDistribute}
              />
            </div>
          )}
        </div>

        {/* Lock / Unlock */}
        <button
          type="button"
          data-testid="toolbar-btn-lock"
          onClick={handleToggleLock}
          disabled={!hasSelection}
          aria-label={isLocked ? i18n.toolbar.unlock : i18n.toolbar.lock}
          title={isLocked ? i18n.toolbar.unlock : i18n.toolbar.lock}
          className={`w-10 h-10 flex items-center justify-center rounded-[var(--radius-md)] transition duration-[var(--transition-fast)] ${
            isLocked
              ? 'bg-[var(--color-warning-surface)] text-[var(--color-warning)] hover:bg-[var(--color-warning-surface-hover)]'
              : 'hover:bg-[var(--color-surface-muted)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
          } disabled:opacity-40 disabled:pointer-events-none`}
        >
          <Icon
            icon={isLocked ? Unlock : Lock}
            size={18}
            label={isLocked ? i18n.toolbar.unlock : i18n.toolbar.lock}
          />
        </button>

        {/* Duplicate */}
        <button
          type="button"
          data-testid="toolbar-btn-duplicate"
          onClick={handleDuplicate}
          disabled={!hasSelection || isLocked}
          aria-label={i18n.toolbar.duplicate}
          title={i18n.toolbar.duplicate}
          className="w-10 h-10 flex items-center justify-center rounded-[var(--radius-md)] hover:bg-[var(--color-surface-muted)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] disabled:opacity-40 disabled:pointer-events-none transition duration-[var(--transition-fast)]"
        >
          <Icon icon={Copy} size={18} label={i18n.toolbar.duplicate} />
        </button>

        {/* Layer Order Menu ("•••") */}
        <div className="relative">
          <button
            type="button"
            data-testid="toolbar-btn-layer-order"
            onClick={() => {
              setIsMenuOpen((prev) => !prev);
              setIsPositionOpen(false);
            }}
            disabled={!hasSelection || isLocked}
            aria-label={i18n.toolbar.layerOrder}
            title={i18n.toolbar.layerOrder}
            aria-haspopup="menu"
            aria-expanded={isMenuOpen}
            className="w-10 h-10 flex items-center justify-center rounded-[var(--radius-md)] hover:bg-[var(--color-surface-muted)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] disabled:opacity-40 disabled:pointer-events-none transition duration-[var(--transition-fast)]"
          >
            <Icon icon={MoreHorizontal} size={18} label={i18n.toolbar.layerOrder} />
          </button>

          {isMenuOpen && (
            <div
              data-testid="layer-order-menu"
              role="menu"
              aria-label={i18n.toolbar.layerOrder}
              className="absolute left-0 top-full mt-1.5 w-44 bg-[var(--color-surface-raised)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] shadow-[var(--shadow-lg)] p-1 z-30 flex flex-col space-y-0.5"
            >
              <button
                type="button"
                data-testid="toolbar-btn-reorder-front"
                role="menuitem"
                aria-label={i18n.toolbar.bringToFront}
                onClick={() => handleReorder('front')}
                className="w-full flex items-center space-x-2 px-2 py-1.5 text-[var(--text-xs-mid)] text-left text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] rounded-[var(--radius-sm)] transition duration-[var(--transition-fast)]"
              >
                <Icon icon={ArrowUpToLine} size={14} label={i18n.toolbar.bringToFront} />
                <span>{i18n.toolbar.bringToFront}</span>
              </button>
              <button
                type="button"
                data-testid="toolbar-btn-reorder-forward"
                role="menuitem"
                aria-label={i18n.toolbar.bringForward}
                onClick={() => handleReorder('forward')}
                className="w-full flex items-center space-x-2 px-2 py-1.5 text-[var(--text-xs-mid)] text-left text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] rounded-[var(--radius-sm)] transition duration-[var(--transition-fast)]"
              >
                <Icon icon={ArrowUp} size={14} label={i18n.toolbar.bringForward} />
                <span>{i18n.toolbar.bringForward}</span>
              </button>
              <button
                type="button"
                data-testid="toolbar-btn-reorder-backward"
                role="menuitem"
                aria-label={i18n.toolbar.sendBackward}
                onClick={() => handleReorder('backward')}
                className="w-full flex items-center space-x-2 px-2 py-1.5 text-[var(--text-xs-mid)] text-left text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] rounded-[var(--radius-sm)] transition duration-[var(--transition-fast)]"
              >
                <Icon icon={ArrowDown} size={14} label={i18n.toolbar.sendBackward} />
                <span>{i18n.toolbar.sendBackward}</span>
              </button>
              <button
                type="button"
                data-testid="toolbar-btn-reorder-back"
                role="menuitem"
                aria-label={i18n.toolbar.sendToBack}
                onClick={() => handleReorder('back')}
                className="w-full flex items-center space-x-2 px-2 py-1.5 text-[var(--text-xs-mid)] text-left text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] rounded-[var(--radius-sm)] transition duration-[var(--transition-fast)]"
              >
                <Icon icon={ArrowDownToLine} size={14} label={i18n.toolbar.sendToBack} />
                <span>{i18n.toolbar.sendToBack}</span>
              </button>
            </div>
          )}
        </div>

        {/* Delete */}
        <button
          type="button"
          data-testid="toolbar-btn-delete"
          onClick={handleDelete}
          disabled={!hasSelection || isLocked}
          aria-label={i18n.toolbar.delete}
          title={i18n.toolbar.delete}
          className="w-10 h-10 flex items-center justify-center rounded-[var(--radius-md)] hover:bg-[var(--color-danger-surface)] text-[var(--color-danger)] disabled:opacity-40 disabled:pointer-events-none transition duration-[var(--transition-fast)]"
        >
          <Icon icon={Trash2} size={18} label={i18n.toolbar.delete} />
        </button>
      </div>
    </div>
  );
}

export default FloatingToolbar;
