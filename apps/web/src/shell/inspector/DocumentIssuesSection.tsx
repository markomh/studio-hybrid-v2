import React from 'react';
import { Document, Issue } from '@studio-hybrid/core';
import { useDocumentStore } from '../../store/documentStore';
import { i18n } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { AlertCircle, AlertTriangle, Info, Wrench, ArrowUpRight } from 'lucide-react';

export interface DocumentIssuesSectionProps {
  document: Document;
  onOpenPreflightTab: () => void;
}

const SEVERITY_ORDER: Issue['severity'][] = ['error', 'warning', 'info'];

export function DocumentIssuesSection({ document, onOpenPreflightTab }: DocumentIssuesSectionProps) {
  const hookPreflightState = useDocumentStore((state) => state.ui.preflight);
  const preflightState =
    typeof window === 'undefined' ? useDocumentStore.getState().ui.preflight : hookPreflightState;
  const fixPreflightIssue = useDocumentStore((state) => state.fixPreflightIssue);
  const setActivePageId = useDocumentStore((state) => state.setActivePageId);
  const selectElement = useDocumentStore((state) => state.selectElement);

  const issues = preflightState.result?.issues || [];
  if (issues.length === 0) return null;

  const groupedBySeverity = SEVERITY_ORDER.map((severity) => ({
    severity,
    items: issues.filter((issue) => issue.severity === severity),
  })).filter((group) => group.items.length > 0);

  const handleIssueClick = (issue: Issue) => {
    if (issue.pageId) {
      setActivePageId(issue.pageId);
    }
    if (issue.elementId) {
      selectElement(issue.elementId);
    }
  };

  const getPageLabel = (pageId?: string) => {
    if (!pageId) return 'Dokumen';
    const idx = document.pages.findIndex((p) => p.id === pageId);
    if (idx === -1) return 'Dokumen';
    return document.pages[idx].role === 'cover' ? 'Sampul' : `Hal ${idx + 1}`;
  };

  return (
    <section
      data-testid="inspector-document-issues"
      aria-label={i18n.inspector.documentIssues}
      className="bg-[var(--color-surface)] border border-[var(--color-danger-border)] rounded-[var(--radius-xl)] p-3 shadow-[var(--shadow-sm)] space-y-2"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Icon icon={AlertTriangle} size={14} className="text-[var(--color-danger)] shrink-0" />
          <h3 className="text-[var(--text-xs)] font-bold tracking-wider uppercase text-[var(--color-text)]">
            {i18n.inspector.documentIssues}
          </h3>
        </div>
        <span className="px-1.5 py-0.5 rounded-[var(--radius-full)] bg-[var(--color-danger-surface)] text-[var(--color-danger)] border border-[var(--color-danger-border)] text-[var(--text-2xs)] font-bold font-mono tabular-nums">
          {issues.length}
        </span>
      </div>

      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {groupedBySeverity.map(({ severity, items }) => {
          const isError = severity === 'error';
          const isWarning = severity === 'warning';
          const severityLabel = isError
            ? i18n.inspector.severityErrors
            : isWarning
            ? i18n.inspector.severityWarnings
            : i18n.inspector.severityInfos;

          const containerClasses = isError
            ? 'bg-[var(--color-danger-surface)] border-[var(--color-danger-border)]'
            : isWarning
            ? 'bg-[var(--color-warning-surface)] border-[var(--color-warning-border)]'
            : 'bg-[var(--color-primary-surface)] border-[var(--color-primary-border)]';

          const accentTextClass = isError
            ? 'text-[var(--color-danger)]'
            : isWarning
            ? 'text-[var(--color-warning)]'
            : 'text-[var(--color-primary)]';

          const SeverityIcon = isError ? AlertCircle : isWarning ? AlertTriangle : Info;

          return (
            <div
              key={severity}
              data-testid={`doc-issues-group-${severity}`}
              className="space-y-1"
            >
              <div className="flex items-center justify-between text-[var(--text-2xs)] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                <span className={accentTextClass}>
                  {severityLabel} ({items.length})
                </span>
              </div>

              <div className="space-y-1">
                {items.map((issue, idx) => {
                  const message =
                    (i18n.preflight as Record<string, string>)[issue.code] || issue.code;

                  return (
                    <div
                      key={`${severity}-${issue.code}-${issue.pageId || ''}-${issue.elementId || ''}-${idx}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleIssueClick(issue)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleIssueClick(issue);
                        }
                      }}
                      className={`p-2 rounded-[var(--radius-md)] border text-[var(--text-xs-tight)] cursor-pointer transition duration-[var(--transition-fast)] hover:shadow-[var(--shadow-sm)] space-y-1 ${containerClasses}`}
                    >
                      <div className="flex items-start gap-1.5">
                        <Icon
                          icon={SeverityIcon}
                          size={12}
                          className={`shrink-0 mt-0.5 ${accentTextClass}`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-[var(--color-text)] leading-snug">
                            {message}
                          </p>
                          <div className="flex items-center justify-between gap-2 mt-1">
                            <span className="text-[var(--text-2xs)] font-mono text-[var(--color-text-muted)]">
                              {getPageLabel(issue.pageId)}
                            </span>
                            {issue.fix && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  fixPreflightIssue(issue);
                                }}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--color-primary)] text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)] text-[var(--text-2xs)] font-semibold transition duration-[var(--transition-fast)]"
                              >
                                <Icon icon={Wrench} size={10} />
                                <span>{i18n.preflightUI.fix}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        data-testid="btn-view-all-document-issues"
        onClick={onOpenPreflightTab}
        className="w-full flex items-center justify-center gap-1 py-1 px-2 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] hover:bg-[var(--color-border-muted)] border border-[var(--color-border-muted)] text-[var(--text-xs-tight)] font-medium text-[var(--color-text)] transition duration-[var(--transition-fast)] cursor-pointer"
      >
        <span>{i18n.inspector.viewAllIssues}</span>
        <Icon icon={ArrowUpRight} size={12} />
      </button>
    </section>
  );
}
