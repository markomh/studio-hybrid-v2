// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, screen, cleanup } from '@testing-library/react';
import { createDocument, createDefaultTextElement, GroupElement, ungroup } from '@studio-hybrid/core';
import { PageSvg } from '../../src/canvas/PageSvg';
import { AssetProvider } from '../../src/shell/AssetContext';
import { useDocumentStore } from '../../src/store/documentStore';

describe('Canvas Group Drag & Deep-Select Behavior', () => {
  const ctx = {
    pageWidthMm: 215.9,
    pageHeightMm: 279.4,
    margins: { topMm: 12.7, bottomMm: 12.7, leftMm: 12.7, rightMm: 12.7 },
  };

  beforeEach(() => {
    const doc = createDocument('letter');
    const el1 = { ...createDefaultTextElement(ctx), id: 'grp-el-1', x: 20, y: 30, w: 60, h: 20, text: 'Satu' };
    const el2 = { ...createDefaultTextElement(ctx), id: 'grp-el-2', x: 20, y: 70, w: 60, h: 20, text: 'Dua' };
    doc.pages[0].elements = [el1, el2];
    useDocumentStore.getState().setDocument(doc);
    useDocumentStore.getState().setSelection(['grp-el-1', 'grp-el-2']);
  });

  afterEach(() => {
    cleanup();
  });

  function renderConnectedPage() {
    const Wrapper = () => {
      const doc = useDocumentStore((s) => s.document);
      const selection = useDocumentStore((s) => s.selection);
      const selectElement = useDocumentStore((s) => s.selectElement);
      const setSelection = useDocumentStore((s) => s.setSelection);
      const clearSelection = useDocumentStore((s) => s.clearSelection);
      const moveSelectionBy = useDocumentStore((s) => s.moveSelectionBy);
      const updateElement = useDocumentStore((s) => s.updateElement);
      const pageId = doc.pages[0].id;

      return (
        <AssetProvider document={doc}>
          <PageSvg
            document={doc}
            pageId={pageId}
            zoom={1}
            showGuides={false}
            selectedIds={selection}
            selectedElementId={selection[0] || null}
            onSelectElement={(id, multi, deepSelect) =>
              id ? selectElement(id, multi, deepSelect) : clearSelection()
            }
            onClearSelection={clearSelection}
            onMarqueeSelect={(ids, multi) =>
              setSelection(multi ? [...selection, ...ids] : ids)
            }
            onMoveSelection={(delta) => moveSelectionBy(pageId, delta)}
            onUpdateElement={(id, updates) => updateElement(pageId, id, updates)}
          />
        </AssetProvider>
      );
    };

    const utils = render(<Wrapper />);
    const svg = screen.getByTestId('page-svg');
    svg.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 215.9,
        height: 279.4,
        right: 215.9,
        bottom: 279.4,
        x: 0,
        y: 0,
        toJSON: () => {},
      } as DOMRect);
    return utils;
  }

  it('moves ALL grouped elements together when dragging any member primitive, while supporting double-click deep select', () => {
    const pageId = useDocumentStore.getState().document.pages[0].id;
    useDocumentStore.getState().groupElements(pageId, ['grp-el-1', 'grp-el-2']);

    const groupId = useDocumentStore.getState().selection[0];
    expect(groupId).toBeTruthy();

    renderConnectedPage();

    const svg = screen.getByTestId('page-svg');
    const firstChildNode = svg.querySelector('[data-element-id="grp-el-1"]') as Element;
    const secondChildNode = svg.querySelector('[data-element-id="grp-el-2"]') as Element;
    expect(firstChildNode).toBeTruthy();
    expect(secondChildNode).toBeTruthy();

    // 1. Single mousedown + drag on child 1 must keep the GROUP selected and translate BOTH children together
    fireEvent.mouseDown(firstChildNode, { clientX: 30, clientY: 35 });
    expect(useDocumentStore.getState().selection).toEqual([groupId]);

    fireEvent.mouseMove(svg, { clientX: 50, clientY: 45 });
    expect(firstChildNode.getAttribute('transform')).toContain('translate(');
    expect(secondChildNode.getAttribute('transform')).toContain('translate(');

    fireEvent.mouseUp(svg);

    const groupAfterDrag = useDocumentStore
      .getState()
      .document.pages[0].elements.find((e) => e.id === groupId) as GroupElement;
    const worldChildrenAfterGroupDrag = ungroup(groupAfterDrag);
    expect(worldChildrenAfterGroupDrag[0].x).toBeGreaterThan(35);
    expect(worldChildrenAfterGroupDrag[1].x).toBeCloseTo(worldChildrenAfterGroupDrag[0].x, 3);
    expect(worldChildrenAfterGroupDrag[1].y - worldChildrenAfterGroupDrag[0].y).toBeCloseTo(40, 3);

    // 2. Double-click child 1 enters deep select and moves ONLY child 1; Esc restores group selection
    fireEvent.doubleClick(firstChildNode);
    expect(useDocumentStore.getState().selection).toEqual(['grp-el-1']);

    fireEvent.mouseDown(firstChildNode, { clientX: 50, clientY: 45 });
    expect(useDocumentStore.getState().selection).toEqual(['grp-el-1']);
    fireEvent.mouseMove(svg, { clientX: 60, clientY: 45 });
    fireEvent.mouseUp(svg);

    const groupAfterDeepDrag = useDocumentStore
      .getState()
      .document.pages[0].elements.find((e) => e.id === groupId) as GroupElement;
    const worldChildrenAfterDeepDrag = ungroup(groupAfterDeepDrag);
    expect(worldChildrenAfterDeepDrag[0].x).toBeGreaterThan(worldChildrenAfterGroupDrag[0].x + 5);
    expect(worldChildrenAfterDeepDrag[1].x).toBeCloseTo(worldChildrenAfterGroupDrag[1].x, 3);

    // Escape exits deep select back to parent group
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useDocumentStore.getState().selection).toEqual([groupId]);
  });
});
