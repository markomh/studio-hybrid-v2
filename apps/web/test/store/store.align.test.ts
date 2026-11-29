import { enablePatches } from 'immer';
enablePatches();

import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../../src/store/documentStore';
import { TextElement, GroupElement, createDocument, margins, getElementDefinition, ungroup } from '@studio-hybrid/core';

describe('Store Align & Distribute Actions', () => {
  const makeText = (id: string, x: number, y: number, w = 40, h = 20, extra: Partial<TextElement> = {}): TextElement => ({
    id,
    type: 'text',
    x,
    y,
    w,
    h,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    text: 'Sample',
    fontFamily: 'sans',
    fontSizePt: 14,
    lineHeight: 1.2,
    letterSpacingPt: 0,
    bold: false,
    italic: false,
    underline: false,
    caps: false,
    align: 'left',
    color: '#000000',
    ...extra,
  });

  beforeEach(() => {
    const doc = createDocument('letter');
    doc.pages = [
      {
        id: 'page-1',
        role: 'body',
        elements: [
          makeText('el-1', 40, 40, 40, 20),
          makeText('el-2', 60, 70, 20, 20),
          makeText('el-3', 120, 130, 30, 20),
        ],
      },
    ];
    useDocumentStore.getState().setDocument(doc);
  });

  it('aligns single unlocked element to safe-margin by default and supports page trim target with 1 Undo entry', () => {
    const store = useDocumentStore.getState();
    const initialDoc = JSON.parse(JSON.stringify(store.document));
    const pageMargins = margins(store.document, 0);

    store.setSelection(['el-1']);
    store.alignSelection('page-1', 'left');

    const afterMarginAlign = useDocumentStore.getState();
    expect(afterMarginAlign.past.length).toBe(1);
    expect(afterMarginAlign.document.pages[0].elements[0].x).toBeCloseTo(pageMargins.leftMm, 4);

    // Align to page trim (x = 0)
    afterMarginAlign.alignSelection('page-1', 'left', 'page');
    expect(useDocumentStore.getState().past.length).toBe(2);
    expect(useDocumentStore.getState().document.pages[0].elements[0].x).toBe(0);

    // No-op align left to page again should not add an undo entry
    useDocumentStore.getState().alignSelection('page-1', 'left', 'page');
    expect(useDocumentStore.getState().past.length).toBe(2);

    // Undo twice restores original doc
    useDocumentStore.getState().undo();
    useDocumentStore.getState().undo();
    expect(useDocumentStore.getState().document).toEqual(initialDoc);
  });

  it('does not move locked elements and skips history on no-op', () => {
    const store = useDocumentStore.getState();
    store.updateElement('page-1', 'el-1', { locked: true });
    const beforePast = useDocumentStore.getState().past.length;
    const beforeDoc = JSON.parse(JSON.stringify(useDocumentStore.getState().document));

    store.setSelection(['el-1']);
    store.alignSelection('page-1', 'left', 'page');

    expect(useDocumentStore.getState().past.length).toBe(beforePast);
    expect(useDocumentStore.getState().document).toEqual(beforeDoc);
  });

  it('aligns multi-selection to unified selection bounds and distributes 3+ elements with 1 Undo entry', () => {
    const store = useDocumentStore.getState();
    const initialDoc = JSON.parse(JSON.stringify(store.document));

    store.setSelection(['el-1', 'el-2', 'el-3']);
    store.alignSelection('page-1', 'left');

    // Minimum x among [40, 60, 120] is 40
    const alignedEls = useDocumentStore.getState().document.pages[0].elements;
    expect(alignedEls.map((e) => e.x)).toEqual([40, 40, 40]);
    expect(useDocumentStore.getState().past.length).toBe(1);

    useDocumentStore.getState().undo();
    expect(useDocumentStore.getState().document).toEqual(initialDoc);

    // Distribute horizontally: el-1 (40..80), el-2 (60..80), el-3 (120..150)
    // Span = 150 - 40 = 110; occupied = 40 + 20 + 30 = 90; gap = 10 -> el-2 x = 40 + 40 + 10 = 90
    useDocumentStore.getState().distributeSelection('page-1', 'horizontal');
    const distributedEls = useDocumentStore.getState().document.pages[0].elements;
    expect(distributedEls[1].x).toBeCloseTo(90, 4);
    expect(useDocumentStore.getState().past.length).toBe(1);

    useDocumentStore.getState().undo();
    expect(useDocumentStore.getState().document).toEqual(initialDoc);
  });

  it('aligns deep-selected child inside a GroupElement and updates parent group bounds', () => {
    const store = useDocumentStore.getState();
    store.groupElements('page-1', ['el-1', 'el-2']);
    const group = useDocumentStore
      .getState()
      .document.pages[0].elements.find((e) => getElementDefinition(e)?.capabilities.isGroup);
    expect(group).toBeDefined();

    // Deep-select el-2 inside group and align right to page (trim = 215.9mm)
    store.setSelection(['el-2']);
    const pastBefore = useDocumentStore.getState().past.length;
    store.alignSelection('page-1', 'right', 'page');

    expect(useDocumentStore.getState().past.length).toBe(pastBefore + 1);
    const updatedGroup = useDocumentStore
      .getState()
      .document.pages[0].elements.find((e) => getElementDefinition(e)?.capabilities.isGroup)!;
    const trimW = useDocumentStore.getState().document.meta.trim.widthMm;
    expect(updatedGroup.x + updatedGroup.w).toBeCloseTo(trimW, 3);
  });

  it('distributes deep-selected child inside a 90deg rotated GroupElement while preserving sibling world coordinates', () => {
    const doc = createDocument('letter');
    const rotatedGroup: GroupElement = {
      id: 'grp-rot',
      type: 'group',
      x: 40,
      y: 40,
      w: 40,
      h: 40,
      rotation: 90,
      opacity: 1,
      locked: false,
      hidden: false,
      children: [
        // With 90deg rotation around (60, 60):
        // childA center (50,50) -> world (70, 50) -> world box [60..80, 40..60]
        // childB center (70,70) -> world (50, 70) -> world box [40..60, 60..80]
        makeText('child-a', 0, 0, 20, 20),
        makeText('child-b', 20, 20, 20, 20),
      ],
    };
    const extLeft = makeText('ext-left', 20, 40, 20, 20);   // x: 20..40
    const extRight = makeText('ext-right', 120, 40, 20, 20); // x: 120..140

    doc.pages = [
      {
        id: 'page-1',
        role: 'body',
        elements: [extLeft, rotatedGroup, extRight],
      },
    ];
    useDocumentStore.getState().setDocument(doc);
    const initialDoc = JSON.parse(JSON.stringify(useDocumentStore.getState().document));

    useDocumentStore.getState().setSelection(['ext-left', 'child-a', 'ext-right'], true);
    useDocumentStore.getState().distributeSelection('page-1', 'horizontal');

    // Total span 20..140 = 120; occupied = 20+20+20 = 60; gap = 30 -> child-a world x = 70 (was 60)
    expect(useDocumentStore.getState().past.length).toBe(1);
    const updatedGroup = useDocumentStore
      .getState()
      .document.pages[0].elements.find((e) => getElementDefinition(e)?.capabilities.isGroup) as GroupElement;
    const worldChildren = ungroup(updatedGroup);
    const worldChildA = worldChildren.find((c) => c.id === 'child-a')!;
    const worldChildB = worldChildren.find((c) => c.id === 'child-b')!;

    expect(worldChildA.x).toBeCloseTo(70, 3);
    expect(worldChildA.y).toBeCloseTo(40, 3);
    // Unmoved sibling stays at exact original world coordinates [40, 60]
    expect(worldChildB.x).toBeCloseTo(40, 3);
    expect(worldChildB.y).toBeCloseTo(60, 3);

    // 1 Undo restores exact initial document
    useDocumentStore.getState().undo();
    expect(useDocumentStore.getState().document).toEqual(initialDoc);
  });
});
