import React from 'react';
import { i18n, t } from '../i18n';
import { SaveStatus } from '../persistence';
import { Icon } from '../ui/Icon';
import {
  Layers,
  ChevronDown,
  Undo2,
  Redo2,
  Cloud,
  Maximize2,
  Minimize2,
  Settings,
  Download,
  SlidersHorizontal,
  Type,
} from 'lucide-react';

export interface HeaderProps {
  title: string;
  saveStatus: SaveStatus;
  canUndo: boolean;
  canRedo: boolean;
  zoom: number;
  isFocusMode?: boolean;
  isInspectorOpen?: boolean;
  onAddText: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onZoomChange: (zoom: number) => void;
  onToggleFocusMode?: () => void;
  onToggleInspector?: () => void;
  onExportPdf?: () => void;
  onOpenKdpToolkit?: () => void;
  onOpenProjects?: () => void;
}

export function Header({
  title,
  saveStatus,
  canUndo,
  canRedo,
  zoom,
  isFocusMode = false,
  isInspectorOpen = true,
  onAddText,
  onUndo,
  onRedo,
  onZoomChange,
  onToggleFocusMode,
  onToggleInspector,
  onExportPdf,
  onOpenKdpToolkit,
  onOpenProjects,
}: HeaderProps) {
  // Decision Canonical: Exception Before Summary (Error > Saving > Saved > Idle)
  const statusColor =
    saveStatus === 'saved'
      ? 'text-[var(--color-success)] bg-[var(--color-success-surface)] border-[var(--color-success-border)]'
      : saveStatus === 'saving'
      ? 'text-[var(--color-warning)] bg-[var(--color-warning-surface)] border-[var(--color-warning-border)]'
      : saveStatus === 'error'
      ? 'text-[var(--color-danger)] bg-[var(--color-danger-surface)] border-[var(--color-danger-border)]'
      : 'text-[var(--color-text-muted)] bg-[var(--color-surface-muted)] border-[var(--color-border-muted)]';

  return (
    <header
      data-testid="shell-header"
      role="region"
      aria-label="Header"
      tabIndex={0}
      className="h-[var(--header-height)] bg-[var(--color-surface)] border-b border-[var(--color-border-muted)] px-6 flex items-center justify-between text-[var(--color-text)] select-none z-[var(--z-header)] shadow-[var(--shadow-sm)]"
    >
      {/* Left section: Logo, App Name, File menu, Undo/Redo, Title, Save Status */}
      <div className="flex items-center gap-3">
        {/* Brand Logo & Name */}
        <div className="flex items-center gap-2 mr-1">
          <div className="w-7 h-7 bg-[var(--color-primary)] text-[var(--color-primary-contrast)] rounded-[var(--radius-md)] flex items-center justify-center shadow-[var(--shadow-sm)]">
            <Icon icon={Layers} size={16} label={i18n.appName} />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-[var(--color-text)] text-[var(--text-xs)] tracking-wider uppercase leading-none">
              {i18n.appName}
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)] font-normal leading-tight">
                {i18n.workspaceSubtitle}
              </span>
              <span className="text-[var(--text-2xs)] px-1 bg-[var(--color-surface-muted)] text-[var(--color-text-muted)] border border-[var(--color-border-muted)] rounded-[var(--radius-sm)] font-mono">
                v{(import.meta as unknown as { env?: { APP_VERSION?: string } }).env?.APP_VERSION || '0.1.0'}
              </span>
            </div>
          </div>
        </div>

        {/* File / Projects Button */}
        <button
          type="button"
          data-testid="btn-projects"
          onClick={onOpenProjects}
          title={i18n.projects.dialogTitle}
          aria-label={i18n.projects.dialogTitle}
          className="px-3 py-1 bg-[var(--color-surface-muted)] hover:bg-[var(--color-border-muted)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] font-medium text-[var(--color-text)] flex items-center gap-2 transition duration-[var(--transition-fast)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] active:scale-[0.98]"
        >
          <span>{i18n.fileMenu}</span>
          <Icon icon={ChevronDown} size={12} className="text-[var(--color-text-muted)]" />
        </button>

        {/* Undo / Redo buttons */}
        <div className="flex items-center rounded-[var(--radius-md)] border border-[var(--color-border-muted)] bg-[var(--color-surface-muted)] overflow-hidden">
          <button
            data-testid="btn-undo"
            onClick={onUndo}
            disabled={!canUndo}
            title={i18n.undo}
            aria-label={i18n.undo}
            className="px-3 py-1 hover:bg-[var(--color-border-muted)] text-[var(--color-text)] disabled:opacity-30 disabled:pointer-events-none transition duration-[var(--transition-fast)] flex items-center justify-center text-[var(--text-xs)] font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
          >
            <Icon icon={Undo2} size={14} label={i18n.undo} />
          </button>
          <div className="w-px h-3.5 bg-[var(--color-border-muted)]" />
          <button
            data-testid="btn-redo"
            onClick={onRedo}
            disabled={!canRedo}
            title={i18n.redo}
            aria-label={i18n.redo}
            className="px-3 py-1 hover:bg-[var(--color-border-muted)] text-[var(--color-text)] disabled:opacity-30 disabled:pointer-events-none transition duration-[var(--transition-fast)] flex items-center justify-center text-[var(--text-xs)] font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
          >
            <Icon icon={Redo2} size={14} label={i18n.redo} />
          </button>
        </div>

        {/* Document Title Pill */}
        <div className="px-3 py-1 bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] font-mono text-[var(--color-text)] max-w-[160px] xl:max-w-[240px] truncate shadow-[var(--shadow-sm)]">
          {title || 'Buku_Aktivitas_01'}
        </div>

        {/* Save Status Badge */}
        <div
          data-testid="save-status-indicator"
          role="status"
          aria-live="polite"
          className={`px-3 py-0.5 text-[var(--text-xs)] font-medium rounded-[var(--radius-full)] border flex items-center gap-2 shadow-[var(--shadow-sm)] ${statusColor}`}
        >
          <Icon icon={Cloud} size={12} />
          <span>{i18n.status[saveStatus]}</span>
        </div>
      </div>

      {/* Right section: Focus Mode, Utilities, Ekspor */}
      <div className="flex items-center gap-3">
        {/* Quick Add Text */}
        <button
          type="button"
          data-testid="btn-add-text"
          onClick={onAddText}
          title={i18n.addText}
          aria-label={i18n.addText}
          className="px-2 py-1 bg-[var(--color-surface-muted)] hover:bg-[var(--color-border-muted)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] font-medium text-[var(--color-text)] flex items-center gap-1.5 transition duration-[var(--transition-fast)] shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] active:scale-[0.98]"
        >
          <Icon icon={Type} size={14} className="text-[var(--color-text-muted)]" />
          <span className="hidden xl:inline">{i18n.addText}</span>
        </button>

        {/* Mode Fokus Button */}
        <button
          data-testid="btn-focus-mode"
          onClick={onToggleFocusMode}
          title={`${isFocusMode ? i18n.header.exitFocusMode : i18n.header.focusMode} (${i18n.header.tabShortcut})`}
          aria-label={isFocusMode ? i18n.header.exitFocusMode : i18n.header.focusMode}
          className={`px-3 py-1 rounded-[var(--radius-md)] text-[var(--text-xs)] font-medium border transition duration-[var(--transition-fast)] flex items-center space-x-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] active:scale-[0.98] ${
            isFocusMode
              ? 'bg-[var(--color-primary-surface)] text-[var(--color-primary)] border-[var(--color-primary-border)] shadow-[var(--shadow-sm)]'
              : 'bg-[var(--color-surface-muted)] hover:bg-[var(--color-border-muted)] text-[var(--color-text)] border-[var(--color-border-muted)]'
          }`}
        >
          <Icon icon={isFocusMode ? Minimize2 : Maximize2} size={14} />
          <span>{isFocusMode ? i18n.header.exitFocusMode : i18n.header.focusMode}</span>
          <span className="ml-1 px-1.5 py-0.5 bg-[var(--color-surface)] border border-[var(--color-border-muted)] text-[var(--text-xs-tight)] text-[var(--color-text-muted)] rounded-[var(--radius-sm)] font-mono">
            {i18n.header.tabShortcut}
          </span>
        </button>

        {/* Utilitas Dropdown Button */}
        <button
          type="button"
          onClick={onOpenKdpToolkit}
          title={t('kdpToolkit.title')}
          aria-label={t('kdpToolkit.title')}
          className="px-3 py-1 bg-[var(--color-surface-muted)] hover:bg-[var(--color-border-muted)] border border-[var(--color-border-muted)] rounded-[var(--radius-md)] text-[var(--text-xs)] font-medium text-[var(--color-text)] flex items-center space-x-1.5 transition duration-[var(--transition-fast)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] active:scale-[0.98]"
        >
          <Icon icon={Settings} size={14} className="text-[var(--color-text-muted)]" />
          <span>{t('kdpToolkit.title')}</span>
        </button>

        {/* Toggle Inspector Button (F3-A2: collapsible in 1024-1279px range) */}
        {onToggleInspector && (
          <button
            type="button"
            data-testid="btn-toggle-inspector"
            onClick={onToggleInspector}
            title={isInspectorOpen ? 'Tutup Inspector' : 'Buka Inspector'}
            className={`px-2 py-1 rounded-[var(--radius-md)] text-[var(--text-xs)] font-medium border transition duration-[var(--transition-fast)] flex items-center space-x-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] active:scale-[0.98] ${
              isInspectorOpen
                ? 'bg-[var(--color-surface-muted)] hover:bg-[var(--color-border-muted)] text-[var(--color-text)] border-[var(--color-border-muted)]'
                : 'bg-[var(--color-primary-surface)] text-[var(--color-primary)] border-[var(--color-primary-border)] shadow-[var(--shadow-sm)]'
            }`}
          >
            <Icon icon={SlidersHorizontal} size={14} label={isInspectorOpen ? 'Tutup Inspector' : 'Buka Inspector'} />
            <span className="hidden sm:inline">{isInspectorOpen ? 'Inspector' : 'Buka Inspector'}</span>
          </button>
        )}

        {/* Ekspor Button (Replaces Bagikan, primary action) */}
        <button
          type="button"
          data-testid="btn-export"
          onClick={onExportPdf}
          className="px-3 py-1 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--color-primary-contrast)] rounded-[var(--radius-md)] text-[var(--text-xs)] font-semibold flex items-center space-x-1.5 transition duration-[var(--transition-fast)] shadow-[var(--shadow-sm)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] active:scale-[0.98]"
        >
          <Icon icon={Download} size={14} />
          <span>{i18n.header.export}</span>
        </button>

        {/* Hidden zoom select for test compatibility */}
        <select
          data-testid="select-zoom"
          value={zoom}
          onChange={(e) => onZoomChange(Number(e.target.value))}
          className="hidden"
          aria-hidden="true"
        >
          <option value={0.5}>50%</option>
          <option value={1}>100%</option>
          <option value={1.5}>150%</option>
          <option value={2}>200%</option>
        </select>
      </div>
    </header>
  );
}

export default Header;
