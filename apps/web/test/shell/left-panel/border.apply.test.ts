import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../../../src/store/documentStore';
import { createDocument } from '@studio-hybrid/core';

describe('Border Application & Undo Invariant (F3-B6, Invariant I-5)', () => {
  beforeEach(() => {
    const doc = createDocument('letter');
    // Add two more pages for multi-page testing
    doc.pages.push(
      { id: 'page-2', role: 'body', elements: [] },
      { id: 'page-3', role: 'body', elements: [] }
    );
    useDocumentStore.getState().setDocument(doc);
  });

  it('applying border to active page creates exactly 1 Undo entry; Undo restores previous border', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;
    const initialPastLength = store.past.length;

    // Apply simple border
    useDocumentStore.getState().setPageBorder(pageId, 'simple');

    const stateAfter = useDocumentStore.getState();
    expect(stateAfter.document.pages[0].border).toBe('simple');
    expect(stateAfter.past.length).toBe(initialPastLength + 1);
    expect(stateAfter.past[stateAfter.past.length - 1].label).toBe('setPageBorder');

    // Undo reverts the border
    useDocumentStore.getState().undo();
    const stateAfterUndo = useDocumentStore.getState();
    expect(stateAfterUndo.document.pages[0].border).toBeUndefined();
  });

  it('applying border to all pages creates exactly ONE Undo entry for all pages; Undo restores all pages', () => {
    const store = useDocumentStore.getState();
    const initialPastLength = store.past.length;

    // Apply rounded border to all 3 pages
    useDocumentStore.getState().setAllPagesBorder('rounded');

    const stateAfter = useDocumentStore.getState();
    expect(stateAfter.document.pages[0].border).toBe('rounded');
    expect(stateAfter.document.pages[1].border).toBe('rounded');
    expect(stateAfter.document.pages[2].border).toBe('rounded');

    // Exactly 1 Undo entry for whole operation (Invariant I-5)
    expect(stateAfter.past.length).toBe(initialPastLength + 1);
    expect(stateAfter.past[stateAfter.past.length - 1].label).toBe('setAllPagesBorder');

    // Undo reverts ALL pages in a single step
    useDocumentStore.getState().undo();
    const stateAfterUndo = useDocumentStore.getState();
    expect(stateAfterUndo.document.pages[0].border).toBeUndefined();
    expect(stateAfterUndo.document.pages[1].border).toBeUndefined();
    expect(stateAfterUndo.document.pages[2].border).toBeUndefined();
  });
});
