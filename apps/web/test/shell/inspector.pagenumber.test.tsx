import { describe, it, expect, beforeEach } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { createDocument } from '@studio-hybrid/core';
import { Inspector } from '../../src/shell/Inspector';
import { useDocumentStore } from '../../src/store/documentStore';

describe('F4-2 inspector page numbering controls', () => {
  beforeEach(() => {
    const doc = createDocument('6x9');
    useDocumentStore.getState().setDocument(doc);
  });

  it('renders page numbering configuration card in page inspector mode', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;

    const html = renderToString(
      <Inspector
        document={store.document}
        activePageId={pageId}
        isOpen={true}
        selection={[]}
      />
    );

    expect(html).toContain('data-testid="inspector-page-numbering-card"');
    expect(html).toContain('data-testid="inspector-numbering-style"');
    expect(html).toContain('data-testid="inspector-numbering-start"');
    expect(html).toContain('data-testid="inspector-suppress-first"');
    expect(html).toContain('Penomoran Halaman');
  });

  it('updates page numbering settings via setPageNumbering action', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;

    store.setPageNumbering(pageId, {
      style: 'roman-lower',
      start: 3,
      suppressFirst: true,
    });

    const updatedPage = useDocumentStore.getState().document.pages.find((p) => p.id === pageId);
    expect(updatedPage?.numbering?.style).toBe('roman-lower');
    expect(updatedPage?.numbering?.start).toBe(3);
    expect(updatedPage?.numbering?.suppressFirst).toBe(true);
  });
});
