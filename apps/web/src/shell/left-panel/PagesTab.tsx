import React from 'react';
import { Page, PageRole, collectPuzzlesForSolutions, Document } from '@studio-hybrid/core';
import { i18n } from '../../i18n';
import { Icon } from '../../ui/Icon';
import {
  Plus,
  Copy,
  Trash2,
  ChevronUp,
  ChevronDown,
  CheckCircle2,
  KeyRound,
  AlertCircle,
  AlertTriangle,
  Layers,
} from 'lucide-react';
import { useDocumentStore } from '../../store/documentStore';

export interface PagesTabProps {
  document: Document;
  pages: Page[];
  activePageId: string;
  onSelectPage: (pageId: string) => void;
  onAddPage: (role?: PageRole) => void;
  onDuplicatePage: (pageId: string) => void;
  onDeletePage: (pageId: string) => void;
  onMovePage: (pageId: string, targetIndex: number) => void;
  onGenerateSolutions: () => void;
  onOpenBatchDialog?: () => void;
}

export function PagesTab({
  document,
  pages,
  activePageId,
  onSelectPage,
  onAddPage,
  onDuplicatePage,
  onDeletePage,
  onMovePage,
  onGenerateSolutions,
  onOpenBatchDialog,
}: PagesTabProps) {
  const puzzles = collectPuzzlesForSolutions(document);
  const existingSolutionPages = pages.filter((p) => p.role === 'solutions');
  const hasSolutions = existingSolutionPages.length > 0;

  return (
    <div className="space-y-4" data-testid="shell-pages-tab">
      {/* Primary Decision Banner: Kunci Jawaban (F2-10) */}
      <div className="p-3 rounded-[var(--radius-lg)] bg-[var(--color-surface)] border border-[var(--color-border-muted)] shadow-[var(--shadow-sm)] space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-1.5 text-[var(--text-xs)] font-semibold text-[var(--color-text)]">
            <Icon icon={KeyRound} size={14} className="text-[var(--color-primary)]" />
            <span>{i18n.panelActions.solutionsCount}</span>
          </div>
          <span className="text-[var(--text-xs-tight)] px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--color-surface-muted)] text-[var(--color-text-muted)] font-mono">
            {puzzles.length} puzzle
          </span>
        </div>
        <p className="text-[var(--text-xs)] text-[var(--color-text-muted)] leading-relaxed">
          {i18n.panelActions.solutionsDescription}
        </p>
        <button
          type="button"
          data-testid="generate-solutions-btn"
          onClick={onGenerateSolutions}
          disabled={puzzles.length === 0}
          className="w-full flex items-center justify-center space-x-1.5 px-3 py-1.5 rounded-[var(--radius-md)] text-[var(--text-xs)] font-semibold transition duration-[var(--transition-fast)] bg-[var(--color-primary)] text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)] disabled:opacity-40 disabled:pointer-events-none shadow-[var(--shadow-sm)]"
        >
          <Icon icon={hasSolutions ? CheckCircle2 : KeyRound} size={13} />
          <span>{hasSolutions ? i18n.panelActions.updateSolutions : i18n.panelActions.generateSolutions}</span>
        </button>
      </div>

      {/* Pages Header with Add Page Button */}
      <div className="flex items-center justify-between pt-1">
        <span className="text-[var(--text-xs)] font-bold tracking-wider uppercase text-[var(--color-text-muted)]">
          Daftar Halaman ({pages.length})
        </span>
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={onOpenBatchDialog}
            className="flex items-center space-x-1 px-2 py-1 bg-[var(--color-primary)] text-[var(--color-primary-contrast)] rounded-[var(--radius-md)] text-[var(--text-xs)] font-medium hover:bg-[var(--color-primary-hover)] shadow-[var(--shadow-sm)] transition duration-[var(--transition-fast)]"
          >
            <Icon icon={Layers} size={12} />
            <span>Batch</span>
          </button>
          <button
            type="button"
            onClick={() => onAddPage('body')}
            className="flex items-center space-x-1 px-2 py-1 bg-[var(--color-surface)] border border-[var(--color-border-muted)] text-[var(--color-text)] rounded-[var(--radius-md)] text-[var(--text-xs)] font-medium hover:bg-[var(--color-surface-muted)] shadow-[var(--shadow-sm)] transition duration-[var(--transition-fast)]"
          >
            <Icon icon={Plus} size={12} />
            <span>Tambah</span>
          </button>
        </div>
      </div>

      {/* Real Pages List */}
      <div className="space-y-2">
        {pages.map((page, index) => {
          const isActive = page.id === activePageId;
          const pageNumber = index + 1;
          const roleLabel =
            page.role === 'cover'
              ? 'Cover'
              : page.role === 'front_matter'
              ? 'Front Matter'
              : page.role === 'body'
              ? 'Body'
              : page.role === 'solutions'
              ? 'Solutions'
              : 'Appendix';

          const preflightResult = useDocumentStore.getState().ui?.preflight?.result;
          const pageIssues = preflightResult?.issues.filter((i) => i.pageId === page.id) || [];
          const errorCount = pageIssues.filter((i) => i.severity === 'error').length;
          const warningCount = pageIssues.filter((i) => i.severity === 'warning').length;

          return (
            <div
              key={page.id}
              className={`rounded-[var(--radius-lg)] p-3 transition duration-[var(--transition-fast)] border ${
                isActive
                  ? 'bg-[var(--color-primary-surface)] border-[var(--color-primary-border)] shadow-[var(--shadow-sm)]'
                  : 'bg-[var(--color-surface)] border-[var(--color-border-muted)] hover:bg-[var(--color-surface-muted)]'
              }`}
            >
              <div
                onClick={() => onSelectPage(page.id)}
                className="cursor-pointer flex items-center justify-between mb-2"
              >
                <div className="flex items-center space-x-2">
                  <span
                    className={`text-[var(--text-xs)] font-bold tracking-wider uppercase ${
                      isActive ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'
                    }`}
                  >
                    Halaman {pageNumber}
                  </span>
                  <span
                    className={`text-[var(--text-xs-tight)] px-1.5 py-0.5 rounded-[var(--radius-sm)] border uppercase font-semibold ${
                      page.role === 'solutions'
                        ? 'bg-[var(--color-primary-surface-hover)] border-[var(--color-primary-border)] text-[var(--color-primary)]'
                        : 'bg-[var(--color-surface-muted)] border-[var(--color-border-muted)] text-[var(--color-text-muted)]'
                    }`}
                  >
                    {roleLabel}
                  </span>

                  {/* Preflight Issue Marker (F4-4) */}
                  {errorCount > 0 ? (
                    <div
                      data-testid={`page-issue-badge-${page.id}`}
                      aria-label={`Halaman memiliki ${errorCount} galat preflight`}
                      title={`Halaman ini memiliki ${errorCount} galat preflight`}
                      className="flex items-center gap-0.5 text-[var(--color-danger)] font-mono text-[var(--text-xs-tight)] font-bold"
                    >
                      <Icon icon={AlertCircle} size={12} />
                      <span>{errorCount}</span>
                    </div>
                  ) : warningCount > 0 ? (
                    <div
                      data-testid={`page-issue-badge-${page.id}`}
                      aria-label={`Halaman memiliki ${warningCount} peringatan preflight`}
                      title={`Halaman ini memiliki ${warningCount} peringatan preflight`}
                      className="flex items-center gap-0.5 text-[var(--color-warning)] font-mono text-[var(--text-xs-tight)] font-bold"
                    >
                      <Icon icon={AlertTriangle} size={12} />
                      <span>{warningCount}</span>
                    </div>
                  ) : null}
                </div>
                {isActive && (
                  <span className="text-[var(--text-xs-tight)] font-bold tracking-tight uppercase text-[var(--color-primary)]">
                    {i18n.panel.activeStatus}
                  </span>
                )}
              </div>

              {/* Page Actions toolbar */}
              <div className="flex items-center justify-end space-x-1 border-t border-[var(--color-border-muted)] pt-1.5 mt-1">
                {/* Move Up */}
                <button
                  type="button"
                  onClick={() => onMovePage(page.id, index - 1)}
                  disabled={index === 0}
                  title={i18n.panelActions.moveUp}
                  className="p-1 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] disabled:opacity-20 disabled:pointer-events-none"
                >
                  <Icon icon={ChevronUp} size={12} label={i18n.panelActions.moveUp} />
                </button>

                {/* Move Down */}
                <button
                  type="button"
                  onClick={() => onMovePage(page.id, index + 1)}
                  disabled={index === pages.length - 1}
                  title={i18n.panelActions.moveDown}
                  className="p-1 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] disabled:opacity-20 disabled:pointer-events-none"
                >
                  <Icon icon={ChevronDown} size={12} label={i18n.panelActions.moveDown} />
                </button>

                {/* Duplicate */}
                <button
                  type="button"
                  onClick={() => onDuplicatePage(page.id)}
                  title={i18n.panelActions.duplicatePage}
                  className="p-1 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
                >
                  <Icon icon={Copy} size={12} label={i18n.panelActions.duplicatePage} />
                </button>

                {/* Delete */}
                <button
                  type="button"
                  onClick={() => onDeletePage(page.id)}
                  disabled={pages.length <= 1}
                  title={i18n.panelActions.deletePage}
                  className="p-1 rounded-[var(--radius-sm)] text-[var(--color-danger)] hover:bg-[var(--color-danger-surface)] disabled:opacity-20 disabled:pointer-events-none"
                >
                  <Icon icon={Trash2} size={12} label={i18n.panelActions.deletePage} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
