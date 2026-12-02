import React from 'react';
import { i18n } from '../i18n';
import { Page, PageRole, PaletteEntry, Document, createDocument } from '@studio-hybrid/core';
import { Icon } from '../ui/Icon';
import { X } from 'lucide-react';
import { ElementsTab } from './left-panel/ElementsTab';
import { FrameTab } from './left-panel/FrameTab';
import { PagesTab } from './left-panel/PagesTab';
import { CoverTab } from './left-panel/CoverTab';
import { StructureTab } from './left-panel/StructureTab';

export interface LeftPanelProps {
  isOpen: boolean;
  activeTab: 'elements' | 'frame' | 'pages' | 'cover' | 'structure';
  document?: Document;
  pages: Page[];
  activePageId: string;
  onClose: () => void;
  onAddText?: () => void;
  onAddPaletteItem?: (entry: PaletteEntry) => void;
  onSelectPage: (pageId: string) => void;
  onAddPage: (role?: PageRole) => void;
  onDuplicatePage: (pageId: string) => void;
  onDeletePage: (pageId: string) => void;
  onMovePage: (pageId: string, targetIndex: number) => void;
  onMovePageToRole: (pageId: string, role: PageRole) => void;
  onGenerateSolutions?: () => void;
  onOpenBatchDialog?: () => void;
}

export function LeftPanel({
  isOpen,
  activeTab,
  document,
  pages = [],
  activePageId,
  onClose,
  onAddText,
  onAddPaletteItem,
  onSelectPage,
  onAddPage,
  onDuplicatePage,
  onDeletePage,
  onMovePage,
  onMovePageToRole,
  onGenerateSolutions,
  onOpenBatchDialog,
}: LeftPanelProps) {
  if (!isOpen) return null;

  const handleAddItem = (entry: PaletteEntry) => {
    if (onAddPaletteItem) {
      onAddPaletteItem(entry);
    } else if (onAddText) {
      onAddText();
    }
  };

  return (
    <div
      data-testid="shell-left-panel"
      role="region"
      aria-label="Left Panel"
      tabIndex={0}
      className="w-[var(--panel-width)] bg-[var(--color-surface)] border-r border-[var(--color-border-muted)] flex flex-col text-[var(--color-text)] select-none z-[var(--z-panel)] shadow-[var(--shadow-md)] shrink-0"
    >
      {/* Panel Header */}
      <div className="h-[var(--header-height)] border-b border-[var(--color-border-muted)] px-5 flex items-center justify-between">
        <h2 className="font-semibold text-[var(--text-sm)] text-[var(--color-text)] tracking-tight">
          {activeTab === 'elements'
            ? i18n.panel.canvasElements
            : activeTab === 'frame'
            ? i18n.rail.frame
            : activeTab === 'pages'
            ? i18n.rail.pages
            : activeTab === 'cover'
            ? i18n.panel.coverPanel
            : i18n.rail.structure}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] p-1 rounded-[var(--radius-sm)] transition duration-[var(--transition-fast)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
        >
          <Icon icon={X} size={14} label="Tutup Panel" />
        </button>
      </div>

      {/* Panel Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
        {activeTab === 'elements' && (
          <ElementsTab onAddItem={handleAddItem} />
        )}

        {activeTab === 'frame' && (
          <FrameTab activePageId={activePageId} />
        )}

        {activeTab === 'pages' && (
          <PagesTab
            document={document || createDocument('letter')}
            pages={pages}
            activePageId={activePageId}
            onSelectPage={onSelectPage}
            onAddPage={onAddPage}
            onDuplicatePage={onDuplicatePage}
            onDeletePage={onDeletePage}
            onMovePage={onMovePage}
            onGenerateSolutions={onGenerateSolutions || (() => {})}
            onOpenBatchDialog={onOpenBatchDialog}
          />
        )}

        {activeTab === 'cover' && (
          <CoverTab document={document} />
        )}

        {activeTab === 'structure' && (
          <StructureTab
            document={document || createDocument('letter')}
            onMovePageToRole={onMovePageToRole}
            onAddPage={onAddPage}
            onSelectPage={onSelectPage}
          />
        )}
      </div>
    </div>
  );
}

export default LeftPanel;
