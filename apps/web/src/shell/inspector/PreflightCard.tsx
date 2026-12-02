import React from 'react';
import { Document, Issue } from '@studio-hybrid/core';
import { useDocumentStore } from '../../store/documentStore';
import { getPreflightDisplayInfo } from '../preflight/preflightHelper';
import { i18n } from '../../i18n';
import { Icon } from '../../ui/Icon';
import {
  AlertCircle,
  AlertTriangle,
  Info,
  CheckCircle2,
  RefreshCw,
  Wrench,
} from 'lucide-react';

export interface PreflightCardProps {
  document: Document;
  onSelectIssue?: (pageId?: string, elementId?: string) => void;
}
export function PreflightCard({ document, onSelectIssue }: PreflightCardProps) {
  const hookPreflightState = useDocumentStore((state) => state.ui.preflight);
  const preflightState = typeof window === 'undefined' ? useDocumentStore.getState().ui.preflight : hookPreflightState;
  const runPreflight = useDocumentStore((state) => state.runPreflight);
  const fixPreflightIssue = useDocumentStore((state) => state.fixPreflightIssue);
  const setActivePageId = useDocumentStore((state) => state.setActivePageId);
  const selectElement = useDocumentStore((state) => state.selectElement);

  const displayInfo = getPreflightDisplayInfo(preflightState, document);
  const result = preflightState.result;
  const issues = result?.issues || [];

  const handleRunCheck = () => {
    runPreflight();
  };

  const handleIssueClick = (issue: Issue) => {
    if (issue.pageId) {
      setActivePageId(issue.pageId);
    }
    if (issue.elementId) {
      selectElement(issue.elementId);
    }
    if (onSelectIssue) {
      onSelectIssue(issue.pageId, issue.elementId);
    }
  };

  const handleFixClick = (e: React.MouseEvent, issue: Issue) => {
    e.stopPropagation();
    fixPreflightIssue(issue);
  };

  // Group issues by page (Exception Before Summary)
  const groupedIssues = React.useMemo(() => {
    const map = new Map<string, { id: string; title: string; pageIndex: number; issues: Issue[] }>();

    for (const issue of issues) {
      let key = 'global';
      let title: string = i18n.preflightUI.global;
      let pageIndex = 9999;

      if (issue.pageId) {
        const idx = document.pages.findIndex((p) => p.id === issue.pageId);
        if (idx !== -1) {
          key = issue.pageId;
          pageIndex = idx;
          const pg = document.pages[idx];
          title = pg.role === 'cover' ? 'Sampul' : `Halaman ${idx + 1}`;
        }
      }

      if (!map.has(key)) {
        map.set(key, { id: key, title, pageIndex, issues: [] });
      }
      map.get(key)!.issues.push(issue);
    }

    const groups = Array.from(map.values()).sort((a, b) => a.pageIndex - b.pageIndex);

    // Sort issues within each group: error first, warning second, info third
    const severityOrder = { error: 0, warning: 1, info: 2 };
    for (const g of groups) {
      g.issues.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
    }

    return groups;
  }, [issues, document.pages]);

  return (
    <div
      data-testid="inspector-preflight-card"
      className="bg-[var(--color-surface)] border border-[var(--color-border-muted)] rounded-[var(--radius-xl)] p-3 shadow-[var(--shadow-sm)] space-y-3"
    >
      {/* Header with Title and "Periksa sekarang" Button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Icon icon={AlertCircle} size={15} className="text-[var(--color-primary)]" />
          <span className="text-[var(--text-xs)] font-bold tracking-wider uppercase text-[var(--color-text)]">
            Kesiapan Cetak
          </span>
        </div>
        <button
          type="button"
          data-testid="btn-run-preflight"
          onClick={handleRunCheck}
          className="flex items-center gap-1 px-3 py-1 text-[var(--text-xs)] font-medium rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] hover:bg-[var(--color-border-muted)] border border-[var(--color-border-muted)] text-[var(--color-text)] transition duration-[var(--transition-fast)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
        >
          <Icon
            icon={RefreshCw}
            size={11}
            className={preflightState.isChecking ? 'animate-spin' : ''}
          />
          <span>Periksa sekarang</span>
        </button>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-3 gap-1.5 text-center">
        <div className="bg-[var(--color-surface-muted)] p-2 rounded-[var(--radius-lg)] border border-[var(--color-border-muted)]">
          <div
            data-testid="summary-errors"
            className="text-[var(--text-sm)] font-bold text-[var(--color-danger)] font-mono tabular-nums"
          >
            {result?.summary.errors ?? 0}
          </div>
          <div className="text-[var(--text-2xs)] uppercase font-bold text-[var(--color-text-muted)]">Galat</div>
        </div>
        <div className="bg-[var(--color-surface-muted)] p-2 rounded-[var(--radius-lg)] border border-[var(--color-border-muted)]">
          <div
            data-testid="summary-warnings"
            className="text-[var(--text-sm)] font-bold text-[var(--color-warning)] font-mono tabular-nums"
          >
            {result?.summary.warnings ?? 0}
          </div>
          <div className="text-[var(--text-2xs)] uppercase font-bold text-[var(--color-text-muted)]">
            Peringatan
          </div>
        </div>
        <div className="bg-[var(--color-surface-muted)] p-2 rounded-[var(--radius-lg)] border border-[var(--color-border-muted)]">
          <div
            data-testid="summary-infos"
            className="text-[var(--text-sm)] font-bold text-[var(--color-primary)] font-mono tabular-nums"
          >
            {result?.summary.infos ?? 0}
          </div>
          <div className="text-[var(--text-2xs)] uppercase font-bold text-[var(--color-text-muted)]">Info</div>
        </div>
      </div>

      {/* Current Status Badge */}
      <div className="flex items-center justify-between px-3 py-1.5 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] border border-[var(--color-border-muted)] text-[var(--text-xs)]">
        <span className="text-[var(--color-text-muted)]">Status:</span>
        <span
          data-testid="preflight-status-badge"
          className="font-semibold text-[var(--color-text)]"
        >
          {displayInfo.text}
        </span>
      </div>

      {/* Issues List Grouped by Page */}
      <div className="space-y-3 pt-1">
        {issues.length === 0 ? (
          <div
            data-testid="preflight-clean-state"
            className="p-3 text-center rounded-[var(--radius-lg)] bg-[var(--color-success-surface)] border border-[var(--color-success-border)] text-[var(--color-success)] space-y-1"
          >
            <div className="flex justify-center">
              <Icon icon={CheckCircle2} size={18} />
            </div>
            <p className="text-[var(--text-xs)] font-semibold">
              Tidak ada masalah cetak. Dokumen siap dicetak.
            </p>
          </div>
        ) : (
          groupedIssues.map((group) => (
            <div key={group.id} className="space-y-1.5">
              <div className="text-[var(--text-xs-tight)] font-extrabold tracking-wider uppercase text-[var(--color-text-muted)] flex items-center justify-between border-b border-[var(--color-border-muted)] pb-0.5">
                <span>{group.title}</span>
                <span className="font-mono text-[var(--text-2xs)]">{group.issues.length} masalah</span>
              </div>

              <div className="space-y-1.5">
                {group.issues.map((issue, idx) => {
                  const message =
                    (i18n.preflight as Record<string, string>)[issue.code] || issue.code;
                  const isError = issue.severity === 'error';
                  const isWarning = issue.severity === 'warning';

                  return (
                    <div
                      key={`${group.id}-${issue.code}-${issue.elementId || ''}-${idx}`}
                      data-testid={`issue-row-${issue.code}-${issue.elementId || 'page'}`}
                      onClick={() => handleIssueClick(issue)}
                      className={`p-2 rounded-[var(--radius-md)] border text-[var(--text-xs)] cursor-pointer transition duration-[var(--transition-fast)] hover:shadow-[var(--shadow-sm)] flex flex-col gap-1.5 ${
                        isError
                          ? 'bg-[var(--color-danger-surface-subtle)] border-[var(--color-danger-border)] hover:bg-[var(--color-danger-surface)]'
                          : isWarning
                          ? 'bg-[var(--color-warning-surface-subtle)] border-[var(--color-warning-border)] hover:bg-[var(--color-warning-surface)]'
                          : 'bg-[var(--color-surface-muted)] border-[var(--color-border-muted)] hover:bg-[var(--color-border-muted)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="flex items-start gap-1.5">
                          <Icon
                            icon={isError ? AlertCircle : isWarning ? AlertTriangle : Info}
                            size={13}
                            className={`shrink-0 mt-0.5 ${
                              isError
                                ? 'text-[var(--color-danger)]'
                                : isWarning
                                ? 'text-[var(--color-warning)]'
                                : 'text-[var(--color-primary)]'
                            }`}
                          />
                          <div>
                            <p className="font-medium text-[var(--color-text)] leading-tight">
                              {message}
                            </p>
                            <span className="text-[var(--text-xs-tight)] text-[var(--color-text-muted)] font-mono">
                              Kode: {issue.code}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`text-[var(--text-2xs)] font-bold px-1.5 py-0.5 rounded-[var(--radius-sm)] uppercase shrink-0 ${
                            isError
                              ? 'bg-[var(--color-danger-surface-hover)] text-[var(--color-danger)]'
                              : isWarning
                              ? 'bg-[var(--color-warning-surface-hover)] text-[var(--color-warning)]'
                              : 'bg-[var(--color-primary-surface-hover)] text-[var(--color-primary)]'
                          }`}
                        >
                          {isError ? 'Galat' : isWarning ? 'Peringatan' : 'Info'}
                        </span>
                      </div>

                      {/* Action Fix button if issue provides fix */}
                      {issue.fix && (
                        <div className="flex justify-end pt-0.5">
                          <button
                            type="button"
                            data-testid={`btn-fix-${issue.code}-${issue.elementId}`}
                            onClick={(e) => handleFixClick(e, issue)}
                            className="flex items-center gap-1 px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--color-primary)] text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)] text-[var(--text-xs-tight)] font-semibold transition duration-[var(--transition-fast)] shadow-[var(--shadow-sm)]"
                          >
                            <Icon icon={Wrench} size={10} />
                            <span>Perbaiki</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
