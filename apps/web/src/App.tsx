import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useDocumentStore } from './store/documentStore';
import { AutosaveManager, SaveStatus, recordPaletteUsage, initPersistence } from './persistence';
import { Header, LeftRail, LeftPanel, Inspector, Footer, FloatingToolbar, AssetProvider } from './shell';
import { PreflightScheduler } from './shell/preflight/preflightHelper';
import { PageSvg } from './canvas/PageSvg';
import { ExportDialog } from './shell/export-dialog/ExportDialog';
import { BatchDialog } from './shell/batch-dialog/BatchDialog';
import { KdpToolkitDialog } from './shell/kdp-toolkit-dialog/KdpToolkitDialog';
import { ProjectsDialog } from './shell/projects/ProjectsDialog';
import { RecoveryDialog } from './shell/projects/RecoveryDialog';
import {
  TextElement,
  ImageElement,
  GroupElement,
  PageRole,
  newId,
  listDefinitions,
  getElementDefinition,
  PaletteEntry,
  computeMargins,
  ElementContext,
  coverGeometry,
} from '@studio-hybrid/core';
import { i18n, t } from './i18n';
import { Icon } from './ui/Icon';
import { SlidersHorizontal, AlertCircle, X } from 'lucide-react';

export interface AppProps {
  initialFocusMode?: boolean;
}

export function App({ initialFocusMode = false }: AppProps = {}) {
  const document = useDocumentStore((state) => state.document);
  const past = useDocumentStore((state) => state.past);
  const future = useDocumentStore((state) => state.future);
  const addElement = useDocumentStore((state) => state.addElement);
  const moveElement = useDocumentStore((state) => state.moveElement);
  const updateElement = useDocumentStore((state) => state.updateElement);
  const undo = useDocumentStore((state) => state.undo);
  const redo = useDocumentStore((state) => state.redo);

  // Selection state & actions from store (F3-B3)
  const selection = useDocumentStore((state) => state.selection);
  const selectElement = useDocumentStore((state) => state.selectElement);
  const setSelection = useDocumentStore((state) => state.setSelection);
  const clearSelection = useDocumentStore((state) => state.clearSelection);
  const moveSelectionBy = useDocumentStore((state) => state.moveSelectionBy);
  const cycleSelection = useDocumentStore((state) => state.cycleSelection);

  // Page operations from store (F3-R3)
  const addPage = useDocumentStore((state) => state.addPage);
  const duplicatePage = useDocumentStore((state) => state.duplicatePage);
  const deletePage = useDocumentStore((state) => state.deletePage);
  const movePage = useDocumentStore((state) => state.movePage);
  const movePageToRole = useDocumentStore((state) => state.movePageToRole);
  const generateSolutionsSection = useDocumentStore((state) => state.generateSolutionsSection);
  const runPreflight = useDocumentStore((state) => state.runPreflight);
  const setActiveInspectorTab = useDocumentStore((state) => state.setActiveInspectorTab);

  const [isFocusMode, setIsFocusMode] = useState<boolean>(initialFocusMode);
  const [activeRailTab, setActiveRailTab] = useState<'elements' | 'frame' | 'pages' | 'cover' | 'structure'>('elements');
  const [isPanelOpen, setIsPanelOpen] = useState<boolean>(true);
  const [isInspectorOpen, setIsInspectorOpen] = useState<boolean>(true);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState<boolean>(false);
  const [isBatchDialogOpen, setIsBatchDialogOpen] = useState<boolean>(false);
  const [isKdpToolkitDialogOpen, setIsKdpToolkitDialogOpen] = useState<boolean>(false);
  const [isProjectsDialogOpen, setIsProjectsDialogOpen] = useState<boolean>(false);
  const [recoveryType, setRecoveryType] = useState<'corrupt' | 'private' | null>(null);
  const [recoveryError, setRecoveryError] = useState<Error | undefined>(undefined);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const storeActivePageId = useDocumentStore((state) => state.activePageId);
  const setActivePageId = useDocumentStore((state) => state.setActivePageId);

  // Derive activePageId safely (I-8 Single Source of Truth)
  const isCoverActive = storeActivePageId === 'cover' || (document.cover && storeActivePageId === document.cover.page.id);
  const activePageId = isCoverActive
    ? storeActivePageId
    : document.pages.some((p) => p.id === storeActivePageId)
    ? storeActivePageId
    : document.pages[0]?.id || '';

  const [zoom, setZoom] = useState<number>(1);
  const workspaceRef = useRef<HTMLDivElement>(null);

  const handleFitView = useCallback(() => {
    if (!workspaceRef.current) return;
    const padding = 64; 
    const viewportW = Math.max(100, workspaceRef.current.clientWidth - padding);
    const viewportH = Math.max(100, workspaceRef.current.clientHeight - padding);

    const isCoverActive = activePageId === 'cover' || (document.cover && activePageId === document.cover.page.id);
    let canvasW = document.meta.trim.widthMm;
    let canvasH = document.meta.trim.heightMm;

    if (isCoverActive) {
      const geom = coverGeometry(document.meta, document.pages.length);
      canvasW = geom.wrapTrimWidthMm;
      canvasH = geom.trimHeightMm;
    }

    const scaleX = viewportW / canvasW;
    const scaleY = viewportH / canvasH;
    const pixelsPerMm = Math.min(scaleX, scaleY);
    
    // 1mm = 3.7795275591px in CSS
    setZoom(Number((pixelsPerMm / 3.7795275591).toFixed(4))); 
  }, [document.meta, document.pages.length, document.cover, activePageId]);

  // Reactive zoom on resize
  useEffect(() => {
    if (!workspaceRef.current) return;
    const observer = new ResizeObserver(() => {
      handleFitView();
    });
    observer.observe(workspaceRef.current);
    return () => observer.disconnect();
  }, [handleFitView]);

  // Initial fit view
  useEffect(() => {
    handleFitView();
  }, [activePageId, handleFitView]);

  const selectedElementId = selection[0] || null;
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [showGuides, setShowGuides] = useState<boolean>(true);
  const [isMonochrome, setIsMonochrome] = useState<boolean>(false);
  const [smartAlign, setSmartAlign] = useState<boolean>(true);
  const [snapToGrid, setSnapToGrid] = useState<boolean>(false);
  const [gridSizeMm, setGridSizeMm] = useState<number>(5);

  const handleToggleGuides = () => setShowGuides((prev) => !prev);
  const handleToggleMonochrome = () => setIsMonochrome((prev) => !prev);
  const handleToggleSmartAlign = () => setSmartAlign((prev) => !prev);
  const handleToggleGridSnap = () => setSnapToGrid((prev) => !prev);
  const handleCycleGridSize = () => setGridSizeMm((prev) => (prev === 5 ? 10 : 5));

  const activePage = isCoverActive ? document.cover?.page : document.pages.find((p) => p.id === activePageId);
  const pageRole = activePage ? activePage.role : 'body';

  // Autosave manager instance
  const autosave = useMemo(() => {
    return new AutosaveManager({
      debounceMs: 800,
      onStatusChange: (status) => setSaveStatus(status),
    });
  }, []);

  // Initialize persistence & open last project (or empty) at startup
  useEffect(() => {
    initPersistence().then((lastProject) => {
      if (lastProject?.document) {
        useDocumentStore.getState().setDocument(lastProject.document);
      }
    }).catch(err => {
      console.error('Persistence init failed', err);
      // F4-12: Detect private mode or corruption
      if (err.name === 'SecurityError' || err.name === 'UnknownError' || err.message?.includes('denied')) {
        setRecoveryType('private');
      } else {
        setRecoveryType('corrupt');
        setRecoveryError(err);
      }
    });
  }, []);

  // F4-12: Data Loss Prevention (Tab close during autosave)
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveStatus === 'saving') {
        e.preventDefault();
        e.returnValue = i18n.recovery.closeWarning;
        return i18n.recovery.closeWarning;
      }
      return undefined;
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveStatus]);

  useEffect(() => {
    autosave.trigger(document);
  }, [document, autosave]);

  // Preflight scheduler instance (1000ms debounce)
  const preflightScheduler = useMemo(() => {
    return new PreflightScheduler(() => {
      runPreflight();
    }, 1000);
  }, [runPreflight]);

  // Initial preflight check on mount
  useEffect(() => {
    runPreflight();
  }, [runPreflight]);

  // Debounced preflight on document changes
  useEffect(() => {
    preflightScheduler.trigger();
    return () => preflightScheduler.cancel();
  }, [document, preflightScheduler]);

  // Keyboard shortcut: Tab (Focus Mode), Esc (Clear Selection), Arrows (Nudge 1mm / Shift 10mm), Alt+Arrow (Cycle)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      if (e.key === 'Tab') {
        if (
          !target ||
          target === window.document.body ||
          target === window.document.documentElement ||
          target.getAttribute('data-testid') === 'shell-canvas-workspace' ||
          target.getAttribute('data-testid') === 'btn-focus-mode'
        ) {
          e.preventDefault();
          setIsFocusMode((prev) => !prev);
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (selection.length === 1 && activePage) {
          const selectedId = selection[0];
          const parentGroup = activePage.elements.find((el) => {
            const def = getElementDefinition(el);
            return (
              def?.capabilities.isGroup &&
              'children' in el &&
              Array.isArray((el as GroupElement).children) &&
              (el as GroupElement).children.some((c) => c.id === selectedId)
            );
          });
          if (parentGroup) {
            selectElement(parentGroup.id, false);
            return;
          }
        }
        clearSelection();
        return;
      }

      if (e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        cycleSelection(activePageId, e.key === 'ArrowRight' ? 'next' : 'prev');
        return;
      }

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        if (selection.length > 0) {
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0;
          const dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0;
          moveSelectionBy(activePageId, { dx, dy });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePageId, activePage, selection, selectElement, clearSelection, cycleSelection, moveSelectionBy]);

  const handleSelectRailTab = useCallback((tab: 'elements' | 'frame' | 'pages' | 'cover' | 'structure') => {
    setActiveRailTab((current) => {
      if (current === tab) {
        setIsPanelOpen((prev) => !prev);
        return current;
      }
      setIsPanelOpen(true);
      return tab;
    });

    if (tab === 'cover' && document.cover) {
      setActivePageId(document.cover.page.id);
      useDocumentStore.getState().setActivePageId(document.cover.page.id);
    }
  }, [document.cover]);

  // Synchronize activePageId when cover is created while cover tab is open
  useEffect(() => {
    if (activeRailTab === 'cover' && document.cover) {
      setActivePageId(document.cover.page.id);
      useDocumentStore.getState().setActivePageId(document.cover.page.id);
    }
  }, [activeRailTab, document.cover]);

  const handleToggleFocusMode = useCallback(() => {
    setIsFocusMode((prev) => !prev);
  }, []);

  // Add Page: creates new page after active page and switches focus to it
  const handleAddPage = useCallback(
    (role: PageRole = 'body') => {
      const newId = addPage(role, activePageId);
      setActivePageId(newId);
    },
    [addPage, activePageId]
  );

  // Duplicate Page: clones active/selected page and focuses new copy
  const handleDuplicatePage = useCallback(
    (pageId: string) => {
      const newId = duplicatePage(pageId);
      if (newId) {
        setActivePageId(newId);
      }
    },
    [duplicatePage]
  );

  // Delete Page: moves focus to nearest remaining page (confirmed decision)
  const handleDeletePage = useCallback(
    (pageId: string) => {
      if (document.pages.length <= 1) return;
      const currentIndex = document.pages.findIndex((p) => p.id === pageId);
      if (pageId === activePageId) {
        const nextIndex = currentIndex > 0 ? currentIndex - 1 : 1;
        const targetPage = document.pages[nextIndex];
        if (targetPage) {
          setActivePageId(targetPage.id);
        }
      }
      deletePage(pageId);
    },
    [document.pages, activePageId, deletePage]
  );

  // Page index for Footer
  const activePageIndex = Math.max(0, document.pages.findIndex((p) => p.id === activePageId));
  const handlePageChange = useCallback(
    (index: number) => {
      const target = document.pages[index];
      if (target) {
        setActivePageId(target.id);
      }
    },
    [document.pages]
  );

  // Export PDF: opens the Export Dialog
  const handleExportPdf = useCallback(() => {
    setIsExportDialogOpen(true);
  }, []);

  // Add Text Element with UUID (F3-R3)
  const handleAddText = useCallback(() => {
    if (!activePageId) return;

    const elementId = newId();
    const activePage = document.pages.find((p) => p.id === activePageId) || document.pages[0];
    const newElement: TextElement = {
      id: elementId,
      type: 'text',
      x: 30,
      y: 40 + (activePage?.elements.length || 0) * 15,
      w: 80,
      h: 20,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: i18n.defaultText,
      fontFamily: 'sans',
      fontSizePt: 14,
      lineHeight: 1.2,
      letterSpacingPt: 0,
      bold: false,
      italic: false,
      underline: false,
      caps: false,
      align: 'left',
      color: '#000000',
    };

    addElement(activePageId, newElement);
    selectElement(elementId);
  }, [activePageId, document.pages, addElement, selectElement]);

  // Helper to get element context for active page
  const getActiveElementContext = useCallback((): ElementContext => {
    const pageIndex = Math.max(0, document.pages.findIndex((p) => p.id === activePageId));
    const margins = computeMargins(document, pageIndex);
    const widthMm = document.meta.trim.widthMm;
    const heightMm = document.meta.trim.heightMm;
    return {
      pageWidthMm: widthMm,
      pageHeightMm: heightMm,
      margins,
    };
  }, [document, activePageId]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = useCallback(
    async (file: File) => {
      if (!activePageId) return;
      setUploadError(null);
      const { storeAsset } = await import('./persistence/assets');
      let objectUrl: string | null = null;

      try {
        const assetId = await storeAsset(file);
        const ctx = getActiveElementContext();

        // Temporary load to get dimensions for ratio
        const img = new Image();
        objectUrl = URL.createObjectURL(file);
        img.src = objectUrl;
        await img.decode();

        const availW = ctx.pageWidthMm - ctx.margins.leftMm - ctx.margins.rightMm;
        const initialW = Math.min(100, availW * 0.6);
        const ratio = img.width / img.height;
        const initialH = initialW / ratio;

        const newElement: ImageElement = {
          id: newId(),
          type: 'image',
          x: ctx.margins.leftMm,
          y: ctx.margins.topMm,
          w: Number(initialW.toFixed(2)),
          h: Number(initialH.toFixed(2)),
          rotation: 0,
          opacity: 1,
          locked: false,
          hidden: false,
          source: { kind: 'asset', assetId },
          fit: 'contain',
          flipH: false,
        };

        addElement(activePageId, newElement);
        selectElement(newElement.id);
        recordPaletteUsage('image-placeholder');
      } catch (err: unknown) {
        const rawKey = err instanceof Error ? err.message : 'image.invalidFormat';
        const translated = t(rawKey);
        setUploadError(translated !== rawKey ? translated : i18n.image.invalidFormat);
      } finally {
        if (objectUrl) {
          URL.revokeObjectURL(objectUrl);
        }
      }
    },
    [activePageId, addElement, getActiveElementContext, selectElement]
  );

  // Add element from palette via click/enter
  const handleAddPaletteItem = useCallback(
    (entry: PaletteEntry) => {
      if (!activePageId) return;

      if (entry.id === 'image-placeholder') {
        fileInputRef.current?.click();
        return;
      }

      const ctx = getActiveElementContext();
      const newElement = entry.createDefault ? entry.createDefault(ctx) : entry.create(ctx);
      addElement(activePageId, newElement);
      selectElement(newElement.id);
      recordPaletteUsage(entry.id);
    },
    [activePageId, getActiveElementContext, addElement, selectElement]
  );

  // Drop element from palette onto canvas
  const handleDropPaletteItem = useCallback(
    (paletteId: string, pointMm: { x: number; y: number }) => {
      if (!activePageId) return;

      if (paletteId === 'image-placeholder') {
        // Drop-to-upload not fully supported in this card, fallback to normal upload
        fileInputRef.current?.click();
        return;
      }

      const allEntries = listDefinitions().flatMap((d) => d.palette);
      const entry = allEntries.find((e) => e.id === paletteId);
      if (!entry) return;

      const ctx = getActiveElementContext();
      const newElement = entry.createDefault ? entry.createDefault(ctx) : entry.create(ctx);

      const widthMm = document.meta.trim.widthMm;
      const heightMm = document.meta.trim.heightMm;

      const clampedX = Math.max(0, Math.min(pointMm.x - newElement.w / 2, Math.max(0, widthMm - newElement.w)));
      const clampedY = Math.max(0, Math.min(pointMm.y - newElement.h / 2, Math.max(0, heightMm - newElement.h)));

      newElement.x = Number(clampedX.toFixed(2));
      newElement.y = Number(clampedY.toFixed(2));

      addElement(activePageId, newElement);
      selectElement(newElement.id);
      recordPaletteUsage(entry.id);
    },
    [activePageId, document, getActiveElementContext, addElement, selectElement]
  );

  return (
    <AssetProvider document={document}>
      <input
        type="file"
        ref={fileInputRef}
        data-testid="hidden-file-input"
        className="hidden"
        accept="image/png,image/jpeg"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleImageUpload(file);
          e.target.value = '';
        }}
      />
      <div className="min-width-warning">
        {i18n.minWidthWarning}
      </div>
      <div className="app-shell flex flex-col h-screen bg-[var(--color-surface)] text-[var(--color-text)] overflow-hidden font-sans select-none">
        {/* Zone 1: Header */}
        <Header
          title={document.meta.name}
          saveStatus={saveStatus}
          canUndo={past.length > 0}
          canRedo={future.length > 0}
          zoom={zoom}
          isFocusMode={isFocusMode}
          isInspectorOpen={isInspectorOpen}
          onAddText={handleAddText}
          onUndo={undo}
          onRedo={redo}
          onZoomChange={setZoom}
          onToggleFocusMode={handleToggleFocusMode}
          onToggleInspector={() => setIsInspectorOpen((prev) => !prev)}
          onExportPdf={handleExportPdf}
          onOpenKdpToolkit={() => setIsKdpToolkitDialogOpen(true)}
          onOpenProjects={() => setIsProjectsDialogOpen(true)}
        />

        {/* Middle Row: Rail, Panel, Canvas Workspace, Inspector */}
        <div className="flex flex-1 overflow-hidden relative">
          {/* Zone 2: Left Rail (hidden in focus mode) */}
          {!isFocusMode && (
            <LeftRail
              activeTab={activeRailTab}
              onSelectTab={handleSelectRailTab}
              isOpen={isPanelOpen}
              onAddPage={() => handleAddPage('body')}
            />
          )}

          {/* Zone 3: Left Panel (hidden in focus mode or when closed) */}
          {!isFocusMode && isPanelOpen && (
            <LeftPanel
              isOpen={isPanelOpen}
              activeTab={activeRailTab}
              document={document}
              pages={document.pages}
              activePageId={activePageId}
              onClose={() => setIsPanelOpen(false)}
              onAddText={handleAddText}
              onAddPaletteItem={handleAddPaletteItem}
              onSelectPage={(id) => {
                setActivePageId(id);
                useDocumentStore.getState().setActivePageId(id);
              }}
              onAddPage={handleAddPage}
              onDuplicatePage={handleDuplicatePage}
              onDeletePage={handleDeletePage}
              onMovePage={movePage}
              onMovePageToRole={movePageToRole}
              onGenerateSolutions={generateSolutionsSection}
              onOpenBatchDialog={() => setIsBatchDialogOpen(true)}
            />
          )}

          {/* Zone 4: Canvas / Workspace Area (always visible) */}
          <main
            ref={workspaceRef}
            data-testid="shell-canvas-workspace"
            role="region"
            aria-label="Canvas Workspace"
            tabIndex={0}
            className="flex-1 overflow-auto p-8 flex justify-center items-start bg-[var(--color-canvas-bg)] bg-[radial-gradient(var(--color-canvas-dot)_1px,transparent_1px)] [background-size:16px_16px] relative"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                clearSelection();
              }
            }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                clearSelection();
              }
            }}
          >
            {/* Upload validation error banner */}
            {uploadError && (
              <div
                role="alert"
                data-testid="upload-error-banner"
                className="fixed top-14 left-1/2 -translate-x-1/2 z-[var(--z-dialog)] flex items-center gap-2 px-3 py-2 rounded-[var(--radius-md)] bg-[var(--color-danger-surface)] border border-[var(--color-danger-border)] text-[var(--color-danger)] text-[var(--text-xs)] shadow-[var(--shadow-md)]"
              >
                <Icon icon={AlertCircle} size={14} className="shrink-0" />
                <span>{uploadError}</span>
                <button
                  type="button"
                  onClick={() => setUploadError(null)}
                  aria-label={i18n.inspector.close}
                  className="p-0.5 rounded-[var(--radius-sm)] cursor-pointer hover:bg-[var(--color-danger-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
                >
                  <Icon icon={X} size={12} />
                </button>
              </div>
            )}

            {/* FloatingToolbar remains visible in Focus Mode per F3-A2 */}
            <FloatingToolbar
              selectedElementId={selectedElementId}
              selectedIds={selection}
              activePageId={activePageId}
              zoom={zoom}
            />

            {activePageId && (
              <PageSvg
                document={document}
                pageId={activePageId}
                zoom={zoom}
                showGuides={showGuides}
                isMonochrome={isMonochrome}
                smartAlign={smartAlign}
                snapToGrid={snapToGrid}
                gridSizeMm={gridSizeMm}
                selectedIds={selection}
                selectedElementId={selectedElementId}
                onSelectElement={(id, multi, deepSelect) => {
                  if (id) selectElement(id, multi, deepSelect);
                  else clearSelection();
                }}
                onClearSelection={clearSelection}
                onMarqueeSelect={(ids, isShift) => {
                  if (isShift) {
                    const set = new Set([...selection, ...ids]);
                    setSelection(Array.from(set));
                  } else {
                    setSelection(ids);
                  }
                }}
                onMoveSelection={(delta) => moveSelectionBy(activePageId, delta)}
                onMoveElement={(id, x, y) => moveElement(activePageId, id, x, y)}
                onUpdateElement={(id, updates) => updateElement(activePageId, id, updates)}
                onCycleSelection={(direction) => cycleSelection(activePageId, direction)}
                onDropPaletteItem={handleDropPaletteItem}
              />
            )}
          </main>

          {/* Open Inspector toggle button when Inspector is collapsed and not in focus mode */}
          {!isFocusMode && !isInspectorOpen && (
            <button
              type="button"
              data-testid="btn-open-inspector"
              onClick={() => setIsInspectorOpen(true)}
              title={i18n.inspector.open}
              className="absolute right-0 top-16 z-[var(--z-panel)] bg-[var(--color-surface-raised)] border-l border-y border-[var(--color-border-muted)] rounded-l-[var(--radius-md)] p-2 text-[var(--color-text-muted)] cursor-pointer hover:text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] shadow-[var(--shadow-md)] transition duration-[var(--transition-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] active:scale-[0.98]"
            >
              <Icon icon={SlidersHorizontal} size={16} label={i18n.inspector.open} />
            </button>
          )}

          {/* Zone 5: Right Inspector (hidden in focus mode or when closed) */}
          {!isFocusMode && isInspectorOpen && (
            <Inspector
              document={document}
              activePageId={activePageId}
              isOpen={isInspectorOpen}
              onClose={() => setIsInspectorOpen(false)}
            />
          )}
        </div>

        {/* Zone 6: Footer */}
        <Footer
          currentPageIndex={activePageIndex}
          totalPages={document.pages.length}
          zoom={zoom}
          pageRole={pageRole}
          showGuides={showGuides}
          isMonochrome={isMonochrome}
          smartAlign={smartAlign}
          snapToGrid={snapToGrid}
          gridSizeMm={gridSizeMm}
          onPageChange={handlePageChange}
          onZoomChange={setZoom}
          onToggleGuides={handleToggleGuides}
          onToggleMonochrome={handleToggleMonochrome}
          onToggleSmartAlign={handleToggleSmartAlign}
          onToggleGridSnap={handleToggleGridSnap}
          onCycleGridSize={handleCycleGridSize}
          onFitView={handleFitView}
          onOpenPreflight={() => {
            setIsInspectorOpen(true);
            setActiveInspectorTab('preflight');
          }}
        />

        {/* Export Dialog */}
        <ExportDialog 
          open={isExportDialogOpen} 
          onOpenChange={setIsExportDialogOpen} 
        />
        <BatchDialog
          open={isBatchDialogOpen}
          onOpenChange={setIsBatchDialogOpen}
        />
        <KdpToolkitDialog
          open={isKdpToolkitDialogOpen}
          onOpenChange={setIsKdpToolkitDialogOpen}
        />
        <ProjectsDialog
          open={isProjectsDialogOpen}
          onOpenChange={setIsProjectsDialogOpen}
          onOpenProject={async (id) => {
            const { getProject } = await import('./persistence/projects');
            const proj = await getProject(id);
            if (proj?.document) {
              useDocumentStore.getState().setDocument(proj.document);
            }
            setIsProjectsDialogOpen(false);
          }}
        />
        <RecoveryDialog
          type={recoveryType || 'corrupt'}
          open={!!recoveryType}
          onOpenChange={(open) => !open && setRecoveryType(null)}
          error={recoveryError}
        />
      </div>
    </AssetProvider>
  );
}

export default App;
