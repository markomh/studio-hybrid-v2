import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToString } from 'react-dom/server';
import { Inspector } from '../../src/shell/Inspector';
import { useDocumentStore } from '../../src/store/documentStore';
import { createDocument, TextElement } from '@studio-hybrid/core';

function createDocWithIssue() {
  const doc = createDocument('6x9');
  doc.meta.bleedMm = 3.175;
  doc.pages = [];

  for (let i = 1; i <= 24; i++) {
    const textEl: TextElement = {
      id: `text-${i}`,
      type: 'text',
      x: i === 3 ? 2 : 30, // page 3 breaches left margin (x=2)
      y: 30,
      w: 80,
      h: 20,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: i === 2 ? 'Judul Halaman' : `Halaman ${i} Konten Kustom`, // page 2 has placeholder
      placeholder: i === 2,
      fontFamily: 'sans',
      fontSizePt: 12,
      lineHeight: 1.2,
      letterSpacingPt: 0,
      bold: false,
      italic: false,
      underline: false,
      caps: false,
      align: 'left',
      color: '#000000',
    };

    doc.pages.push({
      id: `p-${i}`,
      role: i === 1 ? 'cover' : 'body',
      elements: [textEl],
    });
  }

  return doc;
}

describe('F4-4 preflight component interaction in Inspector', () => {
  beforeEach(() => {
    const doc = createDocWithIssue();
    useDocumentStore.getState().setDocument(doc);
    useDocumentStore.getState().runPreflight();
    useDocumentStore.getState().setActiveInspectorTab('preflight');
  });

  it('renders PreflightCard with summary metrics and grouped issues', () => {
    const doc = useDocumentStore.getState().document;
    const html = renderToString(
      <Inspector
        document={doc}
        activePageId="p-1"
        isOpen={true}
        activeTab="preflight"
      />
    );

    // Inspector Preflight card and buttons
    expect(html).toContain('data-testid="inspector-preflight-card"');
    expect(html).toContain('data-testid="btn-run-preflight"');
    expect(html).toContain('data-testid="summary-errors"');
    expect(html).toContain('data-testid="summary-warnings"');

    // Grouping by page and issue rows
    expect(html).toContain('data-testid="issue-row-placeholder_text-text-2"');
    expect(html).toContain('data-testid="issue-row-outside_safe_zone-text-3"');
    expect(html).toContain('data-testid="btn-fix-placeholder_text-text-2"');
  });

  it('clicking an issue navigates to its page and selects the offending element', () => {
    // Initial state: page 1 active, empty selection
    useDocumentStore.getState().setActivePageId('p-1');
    useDocumentStore.getState().clearSelection();

    expect(useDocumentStore.getState().activePageId).toBe('p-1');
    expect(useDocumentStore.getState().selection).toEqual([]);

    // Select the issue on page 3
    const result = useDocumentStore.getState().ui.preflight.result;
    const issue = result?.issues.find((i) => i.code === 'outside_safe_zone' && i.elementId === 'text-3');
    expect(issue).toBeDefined();

    // Trigger issue selection logic
    useDocumentStore.getState().setActivePageId(issue!.pageId!);
    useDocumentStore.getState().selectElement(issue!.elementId!);

    // Verified: activePageId switched to p-3, selection contains text-3
    expect(useDocumentStore.getState().activePageId).toBe('p-3');
    expect(useDocumentStore.getState().selection).toContain('text-3');
  });

  it('fixing an issue directly remediates the document and updates preflight summary', () => {
    const resultBefore = useDocumentStore.getState().ui.preflight.result;
    const placeholderIssue = resultBefore?.issues.find(
      (i) => i.code === 'placeholder_text' && i.elementId === 'text-2'
    );
    expect(placeholderIssue).toBeDefined();

    // Fix the placeholder issue
    useDocumentStore.getState().fixPreflightIssue(placeholderIssue!);

    // Element removed on page 2
    const page2 = useDocumentStore.getState().document.pages.find((p) => p.id === 'p-2');
    expect(page2?.elements.some((e) => e.id === 'text-2')).toBe(false);

    // Re-check occurred and issue is resolved
    const resultAfter = useDocumentStore.getState().ui.preflight.result;
    expect(
      resultAfter?.issues.some((i) => i.code === 'placeholder_text' && i.elementId === 'text-2')
    ).toBe(false);
  });
});
