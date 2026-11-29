import { describe, it, expect, beforeEach } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { createDocument, TextElement } from '@studio-hybrid/core';
import { Inspector } from '../../src/shell/Inspector';
import { PageSetupDialog } from '../../src/shell/inspector/PageSetupDialog';
import { useDocumentStore } from '../../src/store/documentStore';

function createDocWithMixedIssues() {
  const doc = createDocument('letter');
  doc.meta.bleedMm = 0;
  doc.pages = [
    {
      id: 'p-1',
      role: 'cover',
      elements: [
        {
          id: 'txt-placeholder',
          type: 'text',
          x: 2, // outside safe zone (error)
          y: 20,
          w: 80,
          h: 20,
          rotation: 0,
          opacity: 1,
          locked: false,
          hidden: false,
          text: 'Judul Halaman',
          placeholder: true,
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
        } as TextElement,
      ],
    },
  ];
  return doc;
}

describe('Story 1 & 2: Inspector Information Hierarchy & Page Setup Action', () => {
  beforeEach(() => {
    const doc = createDocWithMixedIssues();
    useDocumentStore.getState().setDocument(doc);
    useDocumentStore.getState().setActiveInspectorTab('properties');
    useDocumentStore.getState().runPreflight();
  });

  it('renders Document Issues section at top of Properti tab above Page Setup when no element is selected', () => {
    const doc = useDocumentStore.getState().document;
    const html = renderToString(
      <Inspector
        document={doc}
        activePageId="p-1"
        isOpen={true}
        selection={[]}
        activeTab="properties"
      />
    );

    expect(html).toContain('data-testid="inspector-document-issues"');
    expect(html).toContain('Document Issues');
    expect(html).toContain('data-testid="btn-open-page-setup"');

    const issuesIdx = html.indexOf('data-testid="inspector-document-issues"');
    const pageSetupIdx = html.indexOf('data-testid="inspector-page-setup-card"');
    const contextIdx = html.indexOf('data-testid="inspector-page-context-card"');

    expect(issuesIdx).toBeGreaterThan(-1);
    expect(pageSetupIdx).toBeGreaterThan(issuesIdx);
    expect(contextIdx).toBeGreaterThan(pageSetupIdx);
  });

  it('renders Document Issues above Transformasi when an element is selected, ordered by severity', () => {
    const doc = useDocumentStore.getState().document;
    const html = renderToString(
      <Inspector
        document={doc}
        activePageId="p-1"
        isOpen={true}
        selection={['txt-placeholder']}
        activeTab="properties"
      />
    );

    const issuesIdx = html.indexOf('data-testid="inspector-document-issues"');
    const transformIdx = html.indexOf('Transformasi');
    expect(issuesIdx).toBeGreaterThan(-1);
    expect(transformIdx).toBeGreaterThan(issuesIdx);

    // Errors appear before Warnings if both exist
    const errGroupIdx = html.indexOf('data-testid="doc-issues-group-error"');
    const warnGroupIdx = html.indexOf('data-testid="doc-issues-group-warning"');
    if (errGroupIdx !== -1 && warnGroupIdx !== -1) {
      expect(errGroupIdx).toBeLessThan(warnGroupIdx);
    }
  });

  it('updates trim, bleed, paper, and margins through updatePageSetup with 1 undo entry', () => {
    const store = useDocumentStore.getState();
    const initialPastLen = store.past.length;

    store.updatePageSetup({
      trim: { preset: '6x9', widthMm: 152.4, heightMm: 228.6 },
      bleedMm: 3.175,
      paper: 'cream',
      margins: { topMm: 15, bottomMm: 15, insideMm: 19.1, outsideMm: 12.7 },
    });

    const updated = useDocumentStore.getState();
    expect(updated.document.meta.trim.preset).toBe('6x9');
    expect(updated.document.meta.trim.widthMm).toBe(152.4);
    expect(updated.document.meta.bleedMm).toBe(3.175);
    expect(updated.document.meta.paper).toBe('cream');
    expect(updated.document.meta.margins.insideMm).toBe(19.1);
    expect(updated.past.length).toBe(initialPastLen + 1);

    updated.undo();
    const reverted = useDocumentStore.getState();
    expect(reverted.document.meta.trim.preset).toBe('letter');
    expect(reverted.document.meta.bleedMm).toBe(0);
  });

  it('exports PageSetupDialog component cleanly', () => {
    expect(typeof PageSetupDialog).toBe('function');
  });
});
