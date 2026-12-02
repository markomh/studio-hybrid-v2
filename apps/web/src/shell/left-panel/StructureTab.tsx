import React, { useState } from 'react';
import { computeSpreads, deriveSections, type Document, type PageRole } from '@studio-hybrid/core';
import { i18n } from '../../i18n';
import { ChevronDown, ChevronRight, Plus, AlertTriangle } from 'lucide-react';
import { Icon } from '../../ui/Icon';

export interface StructureTabProps {
  document: Document;
  onMovePageToRole: (pageId: string, role: PageRole) => void;
  onAddPage: (role?: PageRole) => void;
  onSelectPage: (pageId: string) => void;
}

const ROLE_OPTIONS: PageRole[] = ['cover', 'front_matter', 'body', 'solutions', 'appendix'];

export function StructureTab({ document, onMovePageToRole, onAddPage, onSelectPage }: StructureTabProps) {
  const [view, setView] = useState<'sections' | 'spreads'>('sections');
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const sections = deriveSections(document);
  const spreads = computeSpreads(document.pages.length);
  const solutionsIndex = document.pages.findIndex((page) => page.role === 'solutions');
  const bodyIndex = document.pages.findIndex((page) => page.role === 'body');
  const hasSolutionsBeforeBody = solutionsIndex >= 0 && bodyIndex >= 0 && solutionsIndex < bodyIndex;

  const toggleSection = (key: string) => {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  };

  return (
    <div className="space-y-4" data-testid="shell-structure-tab">
      <div className="flex gap-2" role="tablist" aria-label="Tampilan struktur">
        <button type="button" role="tab" aria-selected={view === 'sections'} onClick={() => setView('sections')} className="px-3 py-1.5 text-xs rounded-[var(--radius-sm)] border">
          {i18n.structure.sections}
        </button>
        <button type="button" role="tab" aria-selected={view === 'spreads'} onClick={() => setView('spreads')} className="px-3 py-1.5 text-xs rounded-[var(--radius-sm)] border">
          {i18n.structure.spreads}
        </button>
      </div>

      {hasSolutionsBeforeBody && (
        <div role="alert" className="flex gap-2 p-2 text-xs border rounded-[var(--radius-sm)]" data-testid="structure-solutions-warning">
          <Icon icon={AlertTriangle} size={14} />
          <span>{i18n.structure.solutionsBeforeBody}</span>
        </div>
      )}

      {view === 'sections' && (
        <div className="space-y-3">
          {sections.length === 0 ? (
            <p className="text-xs text-[var(--color-text-muted)]">{i18n.structure.empty}</p>
          ) : sections.map((section, sectionIndex) => {
            const key = `${section.role}-${section.startIndex}`;
            const isCollapsed = collapsed.has(key);
            return (
              <section key={key} className="border rounded-[var(--radius-md)] p-3 space-y-2" data-testid={`structure-section-${sectionIndex}`}>
                <button type="button" className="w-full flex items-center justify-between" onClick={() => toggleSection(key)} aria-expanded={!isCollapsed}>
                  <span className="font-semibold text-sm">{section.name}</span>
                  <Icon icon={isCollapsed ? ChevronRight : ChevronDown} size={14} />
                </button>
                {!isCollapsed && (
                  <>
                    <div className="text-xs text-[var(--color-text-muted)]">
                      {i18n.structure.range}: {section.range[0]}–{section.range[1]} · {i18n.structure.pagesCount}: {section.pages.length}
                    </div>
                    <div className="text-xs">{i18n.structure.numbering}: {section.numberingStyle} · {section.labelRange}</div>
                    <div className="space-y-1">
                      {section.pages.map((page) => (
                        <div
                          key={page.id}
                          draggable
                          onDragStart={(event) => event.dataTransfer.setData('text/page-id', page.id)}
                          onClick={() => onSelectPage(page.id)}
                          className="flex items-center justify-between gap-2 p-2 border rounded-[var(--radius-md)] cursor-pointer"
                          data-testid={`structure-page-${page.id}`}
                        >
                          <button type="button" onClick={() => onSelectPage(page.id)} className="text-xs text-left">{i18n.structure.page} {document.pages.findIndex((item) => item.id === page.id) + 1}</button>
                          <select
                            aria-label={i18n.structure.moveToSection}
                            value={page.role}
                            onChange={(event) => onMovePageToRole(page.id, event.target.value as PageRole)}
                            className="text-xs max-w-[110px]"
                          >
                            {ROLE_OPTIONS.map((role) => <option key={role} value={role}>{i18n.inspector.roles[role]}</option>)}
                          </select>
                        </div>
                      ))}
                    </div>
                    <div
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => {
                        event.preventDefault();
                        const pageId = event.dataTransfer.getData('text/page-id');
                        if (pageId) onMovePageToRole(pageId, section.role);
                      }}
                      className="text-xs border border-dashed rounded-[var(--radius-md)] p-2"
                      data-testid={`structure-drop-${section.role}`}
                    >
                      <button type="button" onClick={() => onAddPage(section.role)} className="flex items-center gap-1">
                        <Icon icon={Plus} size={12} /> {i18n.structure.addPage}
                      </button>
                    </div>
                  </>
                )}
              </section>
            );
          })}
        </div>
      )}

      {view === 'spreads' && (
        <div className="space-y-2" data-testid="structure-spreads-view">
          {spreads.map((spread, index) => (
            <div key={index} className="flex gap-2 items-center p-2 border rounded-[var(--radius-md)] text-xs">
              {spread.map((pageIndex) => (
                <span key={pageIndex} className="px-2 py-1 border rounded-[var(--radius-sm)]">{pageIndex + 1}</span>
              ))}
            </div>
          ))}
          {spreads.length === 0 && <p className="text-xs text-[var(--color-text-muted)]">{i18n.structure.empty}</p>}
        </div>
      )}
    </div>
  );
}
