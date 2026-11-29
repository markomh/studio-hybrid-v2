import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../../src/store/documentStore';
import { createDocument, TextElement } from '@studio-hybrid/core';

describe('Selection Store Slice (F3-B3)', () => {
  beforeEach(() => {
    const doc = createDocument('letter');
    const el1: TextElement = {
      id: 'el-1',
      type: 'text',
      x: 10,
      y: 10,
      w: 40,
      h: 20,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Text 1',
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
      id: 'el-2',
      x: 60,
      y: 10,
      text: 'Text 2',
    };

    const el3Locked: TextElement = {
      ...el1,
      id: 'el-3-locked',
      x: 110,
      y: 10,
      locked: true,
      text: 'Locked',
    };

    doc.pages[0].elements = [el1, el2, el3Locked];
    useDocumentStore.getState().setDocument(doc);
  });

  it('selects, toggles, and clears selection without adding history entries', () => {
    const store = useDocumentStore.getState();
    const initialPastLength = store.past.length;

    // 1. Select single element
    store.selectElement('el-1');
    expect(useDocumentStore.getState().selection).toEqual(['el-1']);
    expect(useDocumentStore.getState().ui.selection).toEqual(['el-1']);
    // History must NOT change
    expect(useDocumentStore.getState().past.length).toBe(initialPastLength);

    // 2. Select another single element (replaces selection)
    useDocumentStore.getState().selectElement('el-2');
    expect(useDocumentStore.getState().selection).toEqual(['el-2']);
    expect(useDocumentStore.getState().past.length).toBe(initialPastLength);

    // 3. Multi-select (Shift+select adds)
    useDocumentStore.getState().selectElement('el-1', true);
    expect(useDocumentStore.getState().selection).toContain('el-1');
    expect(useDocumentStore.getState().selection).toContain('el-2');
    expect(useDocumentStore.getState().selection.length).toBe(2);
    expect(useDocumentStore.getState().past.length).toBe(initialPastLength);

    // 4. Toggle selection (Shift+select existing removes it)
    useDocumentStore.getState().toggleSelection('el-1');
    expect(useDocumentStore.getState().selection).toEqual(['el-2']);
    expect(useDocumentStore.getState().past.length).toBe(initialPastLength);

    // 5. Clear selection
    useDocumentStore.getState().clearSelection();
    expect(useDocumentStore.getState().selection).toEqual([]);
    expect(useDocumentStore.getState().ui.selection).toEqual([]);
    expect(useDocumentStore.getState().past.length).toBe(initialPastLength);
  });

  it('clears selection when active page changes', () => {
    const store = useDocumentStore.getState();
    const page2Id = store.addPage('body');

    store.selectElement('el-1');
    expect(useDocumentStore.getState().selection).toEqual(['el-1']);

    // Changing active page clears selection
    useDocumentStore.getState().setActivePageId(page2Id);
    expect(useDocumentStore.getState().selection).toEqual([]);
    expect(useDocumentStore.getState().ui.selection).toEqual([]);
  });

  it('removes deleted element ID from selection', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;

    store.setSelection(['el-1', 'el-2']);
    expect(useDocumentStore.getState().selection).toEqual(['el-1', 'el-2']);

    // Delete el-1
    store.deleteElement(pageId, 'el-1');
    expect(useDocumentStore.getState().selection).toEqual(['el-2']);
    expect(useDocumentStore.getState().ui.selection).toEqual(['el-2']);
  });

  it('moves selection by arrow (1mm) and Shift+arrow (10mm), creating one history entry per move', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;

    store.selectElement('el-1');
    const initialPastCount = useDocumentStore.getState().past.length;

    // Normal arrow move: 1 mm
    store.moveSelectionBy(pageId, { dx: 1, dy: 0 });
    const after1mm = useDocumentStore.getState().document.pages[0].elements.find((e) => e.id === 'el-1');
    expect(after1mm?.x).toBe(11);
    expect(useDocumentStore.getState().past.length).toBe(initialPastCount + 1);

    // Shift+arrow move: 10 mm
    useDocumentStore.getState().moveSelectionBy(pageId, { dx: 0, dy: 10 });
    const after10mm = useDocumentStore.getState().document.pages[0].elements.find((e) => e.id === 'el-1');
    expect(after10mm?.y).toBe(20);
    expect(useDocumentStore.getState().past.length).toBe(initialPastCount + 2);

    // Undo reverts the 10mm move
    useDocumentStore.getState().undo();
    const afterUndo = useDocumentStore.getState().document.pages[0].elements.find((e) => e.id === 'el-1');
    expect(afterUndo?.y).toBe(10);
    expect(afterUndo?.x).toBe(11);
  });

  it('does NOT move locked elements and adds NO history entry', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;

    // Select locked element el-3-locked
    store.selectElement('el-3-locked');
    const initialPastCount = useDocumentStore.getState().past.length;

    // Attempt arrow move
    store.moveSelectionBy(pageId, { dx: 1, dy: 0 });

    const lockedEl = useDocumentStore.getState().document.pages[0].elements.find((e) => e.id === 'el-3-locked');
    expect(lockedEl?.x).toBe(110); // Unchanged!
    // No history entry added!
    expect(useDocumentStore.getState().past.length).toBe(initialPastCount);
  });

  it('cycles through selectable elements with Alt+Arrow', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;

    store.cycleSelection(pageId, 'next');
    expect(useDocumentStore.getState().selection).toEqual(['el-1']);

    useDocumentStore.getState().cycleSelection(pageId, 'next');
    expect(useDocumentStore.getState().selection).toEqual(['el-2']);

    useDocumentStore.getState().cycleSelection(pageId, 'prev');
    expect(useDocumentStore.getState().selection).toEqual(['el-1']);
  });

  it('maintains valid non-null, existing element IDs in selection across group, ungroup, undo, and redo', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;

    // Attempting to select non-existent or empty IDs must never pollute selection
    store.setSelection(['el-1', '', 'non-existent-id', 'el-2', 'el-1']);
    expect(useDocumentStore.getState().selection).toEqual(['el-1', 'el-2']);
    expect(useDocumentStore.getState().ui.selection).toEqual(['el-1', 'el-2']);

    // Grouping with duplicate/missing IDs still creates a valid group and selects only that existing group ID
    store.groupElements(pageId, ['el-1', 'non-existent-id', 'el-2', 'el-1']);
    const afterGroup = useDocumentStore.getState();
    expect(afterGroup.selection.length).toBe(1);
    const groupId = afterGroup.selection[0];
    expect(groupId).toBeTruthy();
    expect(afterGroup.ui.selection).toEqual([groupId]);
    expect(afterGroup.document.pages[0].elements.some((e) => e.id === groupId)).toBe(true);

    // Undo grouping: deleted groupId must NOT remain in selection; selection restores to existing children
    afterGroup.undo();
    const afterUndoGroup = useDocumentStore.getState();
    expect(afterUndoGroup.document.pages[0].elements.some((e) => e.id === groupId)).toBe(false);
    expect(afterUndoGroup.selection).toEqual(['el-1', 'el-2']);
    expect(afterUndoGroup.ui.selection).toEqual(['el-1', 'el-2']);

    // Redo grouping: restores valid groupId in selection
    afterUndoGroup.redo();
    const afterRedoGroup = useDocumentStore.getState();
    expect(afterRedoGroup.document.pages[0].elements.some((e) => e.id === groupId)).toBe(true);
    expect(afterRedoGroup.selection).toEqual([groupId]);

    // Ungrouping selects the restored children
    afterRedoGroup.ungroupElement(pageId, groupId);
    const afterUngroup = useDocumentStore.getState();
    expect(afterUngroup.selection).toEqual(['el-1', 'el-2']);

    // Undo ungrouping restores [groupId]
    afterUngroup.undo();
    expect(useDocumentStore.getState().selection).toEqual([groupId]);
  });
});
