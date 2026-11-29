import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../../src/store/documentStore';
import { createDocument, TextElement, GroupElement } from '@studio-hybrid/core';

describe('Group Selection & Store Logic', () => {
  beforeEach(() => {
    const doc = createDocument('letter');
    const el1: TextElement = {
      id: 'child-1',
      type: 'text',
      x: 10,
      y: 10,
      w: 40,
      h: 20,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Child 1',
      fontFamily: 'sans',
      fontSizePt: 12,
      lineHeight: 1.2,
      letterSpacingPt: 0,
      bold: false,
      italic: false,
      underline: false,
      caps: false,
      align: 'left',
      color: '#000',
    };

    const el2: TextElement = {
      ...el1,
      id: 'child-2',
      x: 60,
      y: 10,
      text: 'Child 2',
    };

    doc.pages[0].elements = [el1, el2];
    useDocumentStore.getState().setDocument(doc);
  });

  it('automatically resolves child selection to parent group ID unless deepSelect is true', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;

    store.groupElements(pageId, ['child-1', 'child-2']);
    const updatedStore = useDocumentStore.getState();
    const group = updatedStore.document.pages[0].elements[0] as GroupElement;
    expect(group.type).toBe('group');
    expect(updatedStore.selection).toEqual([group.id]);

    // Clear selection
    updatedStore.clearSelection();
    expect(useDocumentStore.getState().selection).toEqual([]);

    // Selecting child-1 normally should resolve to parent group ID
    useDocumentStore.getState().selectElement('child-1', false, false);
    expect(useDocumentStore.getState().selection).toEqual([group.id]);

    // Selecting child-1 with deepSelect = true should select child-1 directly
    useDocumentStore.getState().selectElement('child-1', false, true);
    expect(useDocumentStore.getState().selection).toEqual(['child-1']);

    // Setting selection with child-2 via setSelection without deepSelect should resolve to group ID
    useDocumentStore.getState().setSelection(['child-2'], false);
    expect(useDocumentStore.getState().selection).toEqual([group.id]);

    // Setting selection with child-2 via setSelection with deepSelect = true should select child-2 directly
    useDocumentStore.getState().setSelection(['child-2'], true);
    expect(useDocumentStore.getState().selection).toEqual(['child-2']);
  });
});
