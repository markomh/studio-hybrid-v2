import React from 'react';
import { i18n } from '../i18n';
import { Icon } from '../ui/Icon';
import {
  ChevronLeft,
  ChevronRight,
  Grid,
  Minus,
  Plus,
  Eye,
  Magnet,
  LayoutGrid,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Clock,
  RefreshCw,
  HelpCircle,
} from 'lucide-react';
import { PageRole } from '@studio-hybrid/core';
import { useDocumentStore } from '../store/documentStore';
import { PreflightDisplayInfo, getPreflightDisplayInfo } from './preflight/preflightHelper';

export interface FooterProps {
  currentPageIndex: number;
  totalPages: number;
  zoom: number;
  pageRole?: PageRole;
  showGuides: boolean;
  isMonochrome: boolean;
  smartAlign?: boolean;
  snapToGrid?: boolean;
  gridSizeMm?: number;
  onPageChange: (index: number) => void;
  onZoomChange: (zoom: number) => void;
  onToggleGuides: () => void;
  onToggleMonochrome: () => void;
  onToggleSmartAlign?: () => void;
  onToggleGridSnap?: () => void;
  onCycleGridSize?: () => void;
  onFitView: () => void;
  preflightDisplay?: PreflightDisplayInfo;
  onOpenPreflight?: () => void;
}

const ROLE_LABELS: Record<PageRole, string> = {
  cover: 'Cover',
  front_matter: 'Front Matter',
  body: 'Body',
  solutions: 'Solutions',
  appendix: 'Appendix',
};

export function Footer({
  currentPageIndex,
  totalPages,
  zoom,
  pageRole = 'body',
  showGuides,
  isMonochrome,
  smartAlign = true,
  snapToGrid = false,
  gridSizeMm = 5,
  onPageChange,
  onZoomChange,
  onToggleGuides,
  onToggleMonochrome,
  onToggleSmartAlign,
  onToggleGridSnap,
  onCycleGridSize,
  onFitView,
  preflightDisplay,
  onOpenPreflight,
}: FooterProps) {
  const hookPreflight = useDocumentStore((state) => state.ui?.preflight);
  const hookDocument = useDocumentStore((state) => state.document);
  const storePreflight = typeof window === 'undefined' ? useDocumentStore.getState().ui?.preflight : hookPreflight;
  const storeDocument = typeof window === 'undefined' ? useDocumentStore.getState().document : hookDocument;
  const preflightInfo =
    preflightDisplay ||
    (storePreflight && storeDocument
      ? getPreflightDisplayInfo(storePreflight, storeDocument)
      : { status: 'idle', text: 'Belum diperiksa', errors: 0, warnings: 0 });

  const pageNumber = currentPageIndex + 1;
  const isRecto = pageNumber % 2 === 1;
  const spreadLabel = isRecto ? i18n.footer.recto : i18n.footer.verso;
  const roleLabel = ROLE_LABELS[pageRole] || 'Body';

  const statusBadgeClasses =
    preflightInfo.status === 'ready'
      ? 'text-[var(--color-success)] bg-[var(--color-success-surface)] border-[var(--color-success-border)] hover:bg-[var(--color-success-surface-hover)] shadow-[var(--shadow-sm)]'
      : preflightInfo.status === 'issues' && preflightInfo.errors > 0
      ? 'text-[var(--color-danger)] bg-[var(--color-danger-surface)] border-[var(--color-danger-border)] hover:bg-[var(--color-danger-surface-hover)] shadow-[var(--shadow-sm)]'
      : preflightInfo.status === 'issues' && preflightInfo.errors === 0
      ? 'text-[var(--color-warning)] bg-[var(--color-warning-surface)] border-[var(--color-warning-border)] hover:bg-[var(--color-warning-surface-hover)] shadow-[var(--shadow-sm)]'
      : preflightInfo.status === 'stale'
      ? 'text-[var(--color-warning)] bg-[var(--color-warning-surface)] border-[var(--color-warning-border)] hover:bg-[var(--color-warning-surface-hover)] shadow-[var(--shadow-sm)]'
      : preflightInfo.status === 'checking'
      ? 'text-[var(--color-text-muted)] bg-[var(--color-surface-muted)] border-[var(--color-border-muted)] hover:bg-[var(--color-border-muted)]'
      : 'text-[var(--color-text-muted)] bg-[var(--color-surface-muted)] border-[var(--color-border-muted)] hover:bg-[var(--color-border-muted)]';

  const StatusIcon =
    preflightInfo.status === 'ready'
      ? CheckCircle2
      : preflightInfo.status === 'issues' && preflightInfo.errors > 0
      ? AlertCircle
      : preflightInfo.status === 'issues' && preflightInfo.errors === 0
      ? AlertTriangle
      : preflightInfo.status === 'stale'
      ? Clock
      : preflightInfo.status === 'checking'
      ? RefreshCw
      : HelpCircle;

  return (
   <footer
  data-testid="shell-footer"
  role="region"
  aria-label="Footer"
  tabIndex={0}
  className="h-[var(--footer-height)] bg-[var(--color-surface)] border-t border-[var(--color-border-muted)] px-4 flex items-center justify-between text-[var(--color-text)] text-[var(--text-xs)] select-none z-[var(--z-footer)] shrink-0 shadow-[var(--shadow-sm)] max-w-full overflow-hidden"
>
  {/* Left: Real Page Navigator, single-line page indicator, and role/side chip */}
  <div className="flex items-center gap-2 shrink-0">
    <button
      type="button"
      onClick={() => onPageChange(Math.max(0, currentPageIndex - 1))}
      disabled={currentPageIndex <= 0}
      className="w-6 h-6 flex items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-muted)] hover:bg-[var(--color-border-muted)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] disabled:opacity-30 disabled:pointer-events-none transition duration-[var(--transition-fast)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] active:scale-[0.98]"
      title={i18n.footer.prevPage}
    >
      <Icon icon={ChevronLeft} size={13} label={i18n.footer.prevPage} />
    </button>

    <div className="flex items-center gap-2 whitespace-nowrap">
      <div className="flex items-center gap-1 font-semibold text-[var(--color-text)]">
        <span className="text-[var(--color-text-muted)] font-normal">{i18n.footer.pageLabel}</span>
        <span>{pageNumber}</span>
        <span className="text-[var(--color-text-muted)] font-normal">{i18n.footer.of}</span>
        <span>{totalPages || 1}</span>
      </div>
      <span className="text-[var(--color-border)]" aria-hidden="true">·</span>
      <span className="text-[var(--text-xs)] text-[var(--color-text-muted)] font-medium">
        {roleLabel} / {spreadLabel}
      </span>
    </div>

    <button
      type="button"
      onClick={() => onPageChange(Math.min(totalPages - 1, currentPageIndex + 1))}
      disabled={currentPageIndex >= totalPages - 1}
      className="w-6 h-6 flex items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] hover:bg-[var(--color-border-muted)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] disabled:opacity-30 disabled:pointer-events-none transition duration-[var(--transition-fast)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] active:scale-[0.98]"
      title={i18n.footer.nextPage}
    >
      <Icon icon={ChevronRight} size={13} label={i18n.footer.nextPage} />
    </button>
  </div>

  {/* Center & Right: Toggles (Snap, Guides, Monochrome), Zoom (25%-400%), Fit View, Preflight Status */}
  <div className="flex items-center gap-2 shrink-0">
    {/* Grouped Snap Alignment Controls: Smart Align + Snap to Grid (+ Grid Step) */}
    <div
      data-testid="snap-controls"
      className="flex items-center h-6 rounded-[var(--radius-md)] border border-[var(--color-border-muted)] bg-[var(--color-surface-muted)] overflow-hidden shrink-0"
    >
      <button
        type="button"
        data-testid="btn-toggle-smart-align"
        aria-pressed={smartAlign}
        aria-label={i18n.footer.toggleSmartAlign}
        onClick={onToggleSmartAlign}
        title={i18n.footer.toggleSmartAlign}
        className={`flex items-center gap-1 px-2 h-full font-medium text-[var(--text-xs)] whitespace-nowrap transition duration-[var(--transition-fast)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] ${
          smartAlign
            ? 'bg-[var(--color-primary-surface)] text-[var(--color-primary)] hover:bg-[var(--color-primary-surface-hover)]'
            : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-border-muted)]'
        }`}
      >
        <Icon icon={Magnet} size={12} />
        <span>{i18n.footer.smartAlign}</span>
      </button>
      <span className="w-px h-4 bg-[var(--color-border)] shrink-0" aria-hidden="true" />
      <button
        type="button"
        data-testid="btn-toggle-grid-snap"
        aria-pressed={snapToGrid}
        aria-label={i18n.footer.toggleGridSnap}
        onClick={onToggleGridSnap}
        title={i18n.footer.toggleGridSnap}
        className={`flex items-center gap-1 px-2 h-full font-medium text-[var(--text-xs)] whitespace-nowrap transition duration-[var(--transition-fast)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] ${
          snapToGrid
            ? 'bg-[var(--color-primary-surface)] text-[var(--color-primary)] hover:bg-[var(--color-primary-surface-hover)]'
            : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-border-muted)]'
        }`}
      >
        <Icon icon={LayoutGrid} size={12} />
        <span>{i18n.footer.snapGrid}</span>
      </button>
      {snapToGrid && (
        <>
          <span className="w-px h-4 bg-[var(--color-border)] shrink-0" aria-hidden="true" />
          <button
            type="button"
            data-testid="btn-cycle-grid-size"
            aria-label={`${i18n.footer.cycleGridSize}: ${gridSizeMm} mm`}
            onClick={onCycleGridSize}
            title={i18n.footer.cycleGridSize}
            className="px-2 h-full font-semibold text-[var(--text-xs)] tabular-nums whitespace-nowrap bg-[var(--color-surface)] text-[var(--color-primary)] hover:bg-[var(--color-primary-surface-subtle)] transition duration-[var(--transition-fast)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
          >
            {gridSizeMm} mm
          </button>
        </>
      )}
    </div>

    {/* Toggle Garis Bantu */}
    <button
      type="button"
      onClick={onToggleGuides}
      className={`flex items-center gap-1.5 px-2 py-0.5 h-6 rounded-[var(--radius-md)] font-medium text-[var(--text-xs)] whitespace-nowrap border transition duration-[var(--transition-fast)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] active:scale-[0.98] ${
        showGuides
          ? 'border-[var(--color-primary-border)] text-[var(--color-primary)] bg-[var(--color-primary-surface-subtle)] hover:bg-[var(--color-primary-surface)] shadow-[var(--shadow-sm)]'
          : 'border-[var(--color-border-muted)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]'
      }`}
      title={i18n.footer.toggleGuides}
    >
      <Icon icon={Grid} size={12} />
      <span>{i18n.footer.guides}</span>
      <span className={`text-[var(--text-2xs)] font-bold px-1.5 py-0.5 rounded-[var(--radius-sm)] uppercase ${showGuides ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)]' : 'bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] text-[var(--color-text-muted)]'}`}>
        {showGuides ? i18n.footer.on : i18n.footer.off}
      </span>
    </button>

    {/* Toggle Monokrom (Koreksi Aksen & Kontras Tinggi) */}
    <button
      type="button"
      onClick={onToggleMonochrome}
      className={`flex items-center gap-1.5 px-2 py-0.5 h-6 rounded-[var(--radius-md)] font-medium text-[var(--text-xs)] whitespace-nowrap border transition duration-[var(--transition-fast)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] active:scale-[0.98] ${
        isMonochrome
          ? 'border-[var(--color-primary-border)] text-[var(--color-primary)] bg-[var(--color-primary-surface-subtle)] hover:bg-[var(--color-primary-surface)] shadow-[var(--shadow-sm)]'
          : 'bg-[var(--color-surface-muted)] border-[var(--color-border-muted)] hover:bg-[var(--color-border-muted)] text-[var(--color-text)]'
      }`}
      title={i18n.footer.toggleMonochrome}
    >
      <Icon icon={Eye} size={12} />
      <span>{i18n.footer.monochrome}</span>
      <span className={`text-[var(--text-2xs)] font-bold px-1.5 py-0.5 rounded-[var(--radius-sm)] uppercase ${isMonochrome ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)]' : 'bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] text-[var(--color-text-muted)]'}`}>
        {isMonochrome ? i18n.footer.on : i18n.footer.off}
      </span>
    </button>

    {/* Zoom Slider and Percentage (25% - 400%) */}
    <div className="flex items-center gap-1.5 bg-[var(--color-surface-muted)] px-2 h-6 border border-[var(--color-border-muted)] rounded-[var(--radius-md)]">
      <button
        type="button"
        onClick={() => onZoomChange(Math.max(0.25, Number((zoom - 0.1).toFixed(2))))}
        className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] flex items-center cursor-pointer rounded-[var(--radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
        title={i18n.footer.zoomOut}
      >
        <Icon icon={Minus} size={11} label={i18n.footer.zoomOut} />
      </button>
      <input
        data-testid="input-zoom"
        type="range"
        min={0.25}
        max={4.0}
        step={0.05}
        value={zoom}
        onChange={(e) => onZoomChange(Number(e.target.value))}
        className="w-16 accent-[var(--color-primary)] cursor-pointer h-1"
      />
      <button
        type="button"
        onClick={() => onZoomChange(Math.min(4.0, Number((zoom + 0.1).toFixed(2))))}
        className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] flex items-center cursor-pointer rounded-[var(--radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
        title={i18n.footer.zoomIn}
      >
        <Icon icon={Plus} size={11} label={i18n.footer.zoomIn} />
      </button>
      <span className="w-10 text-right font-semibold text-[var(--color-text)] text-[var(--text-xs)] tabular-nums">
        {Math.round(zoom * 100)}%
      </span>
    </div>

    {/* Fit View Button */}
    <button
      type="button"
      onClick={onFitView}
      className="bg-[var(--color-surface-muted)] hover:bg-[var(--color-border-muted)] border border-[var(--color-border-muted)] px-2 h-6 rounded-[var(--radius-md)] font-medium text-[var(--color-text)] transition duration-[var(--transition-fast)] text-[var(--text-xs)] shadow-[var(--shadow-sm)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] active:scale-[0.98]"
    >
      {i18n.footer.fit}
    </button>

    <span className="text-[var(--color-border)]" aria-hidden="true">·</span>

    {/* Preflight Status */}
    <button
      type="button"
      data-testid="footer-preflight-status"
      onClick={onOpenPreflight}
      aria-label={`${i18n.preflightUI.title}: ${preflightInfo.text}`}
      className={`h-6 text-[var(--text-xs)] font-medium whitespace-nowrap mr-1 flex items-center gap-1.5 px-3 rounded-[var(--radius-md)] border transition duration-[var(--transition-fast)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] active:scale-[0.98] ${statusBadgeClasses}`}
      title={`${preflightInfo.text} — Klik untuk membuka ${i18n.preflightUI.title}`}
    >
      <Icon
        icon={StatusIcon}
        size={12}
        className={preflightInfo.status === 'checking' ? 'animate-spin' : ''}
      />
      <span>{preflightInfo.text}</span>
    </button>
  </div>
</footer>

  );
}

export default Footer;
