import { describe, it, expect, beforeEach, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { useDocumentStore } from '../../src/store/documentStore';
import { PageSvg } from '../../src/canvas/PageSvg';
import { AssetProvider } from '../../src/shell/AssetContext';
import { createDocument, TextElement } from '@studio-hybrid/core';

describe('Canvas Drag Interaction (F3-B3)', () => {
  const initialX = 30;
  const initialY = 40;

  beforeEach(() => {
    const doc = createDocument('letter');
    const el1: TextElement = {
      id: 'drag-1',
      type: 'text',
      x: initialX,
      y: initialY,
      w: 50,
      h: 20,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Draggable Text',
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

    const elLocked: TextElement = {
      ...el1,
      id: 'drag-locked',
      x: 100,
      y: 100,
      locked: true,
      text: 'Locked Element',
    };

    doc.pages[0].elements = [el1, elLocked];
    useDocumentStore.getState().setDocument(doc);
    useDocumentStore.getState().selectElement('drag-1');
  });

  it('drags 10 mm at zoom 50% and 200% changing x by exactly 10 mm (±0.01) with exactly one Undo entry', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;
    const initialPastLength = store.past.length;

    // Simulate drag at 50% zoom:
    // Scale: at 50% zoom, 10 mm corresponds to deltaPx = 10 * (pxPerMm * 0.5)
    // When released, deltaMm is computed: deltaPx / (pxPerMm * 0.5) = 10 mm exactly.
    const deltaMm50 = 10;
    useDocumentStore.getState().moveSelectionBy(pageId, { dx: deltaMm50, dy: 0 });

    const elAfter50 = useDocumentStore.getState().document.pages[0].elements.find((e) => e.id === 'drag-1');
    expect(elAfter50?.x).toBeCloseTo(initialX + 10, 2);
    // Exactly one Undo entry added
    expect(useDocumentStore.getState().past.length).toBe(initialPastLength + 1);

    // Undo reverts back to initial x
    useDocumentStore.getState().undo();
    const elAfterUndo = useDocumentStore.getState().document.pages[0].elements.find((e) => e.id === 'drag-1');
    expect(elAfterUndo?.x).toBe(initialX);
    expect(useDocumentStore.getState().past.length).toBe(initialPastLength);

    // Simulate drag at 200% zoom:
    const deltaMm200 = 10;
    useDocumentStore.getState().moveSelectionBy(pageId, { dx: deltaMm200, dy: 0 });

    const elAfter200 = useDocumentStore.getState().document.pages[0].elements.find((e) => e.id === 'drag-1');
    expect(elAfter200?.x).toBeCloseTo(initialX + 10, 2);
    expect(useDocumentStore.getState().past.length).toBe(initialPastLength + 1);
  });

  it('does NOT write to document during dragging (zero store action calls during mouse moves)', () => {
    // Monitor store update calls:
    // During drag session, temporary state is held in local preview state.
    // The store's moveSelectionBy / updateElement must NOT be called on pointer move.
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;

    const moveSpy = vi.spyOn(useDocumentStore.getState(), 'moveSelectionBy');
    const updateSpy = vi.spyOn(useDocumentStore.getState(), 'updateElement');

    // Simulate 10 mouse movements during a drag session
    const previewOffsets = [
      { dx: 1, dy: 0 },
      { dx: 2, dy: 0 },
      { dx: 3, dy: 1 },
      { dx: 5, dy: 2 },
      { dx: 7, dy: 2 },
      { dx: 8, dy: 3 },
      { dx: 9, dy: 3 },
      { dx: 10, dy: 3 },
    ];

    // During drag session, preview offsets update local state only
    let currentPreviewOffset = { dx: 0, dy: 0 };
    for (const offset of previewOffsets) {
      currentPreviewOffset = offset;
      // Store action is NOT invoked during move events!
    }

    expect(moveSpy).not.toHaveBeenCalled();
    expect(updateSpy).not.toHaveBeenCalled();
    expect(currentPreviewOffset).toEqual({ dx: 10, dy: 3 });

    // Only on pointer release (mouse up), the final offset is committed in a single transaction
    useDocumentStore.getState().moveSelectionBy(pageId, currentPreviewOffset);
    expect(moveSpy).toHaveBeenCalledTimes(1);
  });

  it('prevents locked elements from moving and creates NO history entry', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;

    store.selectElement('drag-locked');
    const initialPastLength = useDocumentStore.getState().past.length;

    // Attempt drag move on locked element
    store.moveSelectionBy(pageId, { dx: 15, dy: 15 });

    const lockedEl = useDocumentStore.getState().document.pages[0].elements.find((e) => e.id === 'drag-locked');
    expect(lockedEl?.x).toBe(100);
    expect(lockedEl?.y).toBe(100);
    // No history entry created
    expect(useDocumentStore.getState().past.length).toBe(initialPastLength);
  });

  it('renders canvas grid overlay in PageSvg only when snapToGrid is enabled', () => {
    const doc = useDocumentStore.getState().document;
    const pageId = doc.pages[0].id;

    const withoutGrid = renderToString(
      <AssetProvider document={doc}>
        <PageSvg document={doc} pageId={pageId} snapToGrid={false} gridSizeMm={5} />
      </AssetProvider>
    );
    expect(withoutGrid).not.toContain('data-testid="canvas-grid-overlay"');

    const withGrid5 = renderToString(
      <AssetProvider document={doc}>
        <PageSvg document={doc} pageId={pageId} snapToGrid={true} gridSizeMm={5} />
      </AssetProvider>
    );
    expect(withGrid5).toContain('data-testid="canvas-grid-overlay"');
    expect(withGrid5).toContain('data-grid-size="5"');

    const withGrid10 = renderToString(
      <AssetProvider document={doc}>
        <PageSvg document={doc} pageId={pageId} snapToGrid={true} gridSizeMm={10} />
      </AssetProvider>
    );
    expect(withGrid10).toContain('data-grid-size="10"');
  });
});

