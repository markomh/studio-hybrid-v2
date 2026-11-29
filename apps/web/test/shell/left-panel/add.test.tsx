import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../../../src/store/documentStore';
import { createDocument, listDefinitions, computeMargins } from '@studio-hybrid/core';

describe('Palette Add Element & Undo (F3-B6, Invariant I-4, I-5)', () => {
  beforeEach(() => {
    const doc = createDocument('letter');
    useDocumentStore.getState().setDocument(doc);
    useDocumentStore.getState().clearSelection();
  });

  const allEntries = listDefinitions().flatMap((d) => d.palette);

  for (const entry of allEntries) {
    it(`adds "${entry.id}" with createDefault, selects it, creates 1 Undo entry, and undo reverts it`, () => {
      const store = useDocumentStore.getState();
      const pageId = store.document.pages[0].id;
      const initialElementsCount = store.document.pages[0].elements.length;
      const initialPastCount = store.past.length;

      const pageIndex = 0;
      const margins = computeMargins(store.document, pageIndex);
      const ctx = {
        pageWidthMm: store.document.meta.trim.widthMm,
        pageHeightMm: store.document.meta.trim.heightMm,
        margins,
      };

      // 1. Create default element from palette definition
      const newElement = entry.createDefault ? entry.createDefault(ctx) : entry.create(ctx);
      expect(newElement.id).toBeDefined();

      // 2. Add element to store and select it
      useDocumentStore.getState().addElement(pageId, newElement);
      useDocumentStore.getState().selectElement(newElement.id);

      // Verify element was added
      const pageAfterAdd = useDocumentStore.getState().document.pages[0];
      expect(pageAfterAdd.elements.length).toBe(initialElementsCount + 1);
      const added = pageAfterAdd.elements.find((el) => el.id === newElement.id);
      expect(added).toBeDefined();

      // Verify element is selected
      expect(useDocumentStore.getState().selection).toContain(newElement.id);

      // Verify exactly 1 Undo entry created (Invariant I-5)
      expect(useDocumentStore.getState().past.length).toBe(initialPastCount + 1);
      const lastAction = useDocumentStore.getState().past[useDocumentStore.getState().past.length - 1];
      expect(lastAction.label).toBe('addElement');

      // 3. Undo removes the element
      useDocumentStore.getState().undo();

      const pageAfterUndo = useDocumentStore.getState().document.pages[0];
      expect(pageAfterUndo.elements.length).toBe(initialElementsCount);
      expect(pageAfterUndo.elements.find((el) => el.id === newElement.id)).toBeUndefined();
    });
  }
});
