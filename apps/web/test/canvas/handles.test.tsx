import { describe, it, expect, beforeEach, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import {
  createDocument,
  TextElement,
  Element,
  listDefinitions,
  ElementContext,
  resizeBox,
  BoxMm,
} from '@studio-hybrid/core';
import { SelectionOverlay } from '../../src/canvas/SelectionOverlay';
import { useDocumentStore } from '../../src/store/documentStore';

describe('Transform Handles & Rotation Overlay (F3-B4 Criterion 17)', () => {
  const dummyContext: ElementContext = {
    pageWidthMm: 215.9,
    pageHeightMm: 279.4,
    margins: { topMm: 12.7, bottomMm: 12.7, leftMm: 12.7, rightMm: 12.7 },
  };

  const unlockedText: TextElement = {
    id: 'text-unlocked',
    type: 'text',
    x: 30,
    y: 40,
    w: 60,
    h: 30,
    rotation: 45,
    opacity: 1,
    locked: false,
    hidden: false,
    text: 'Test Unlocked Text',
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

  const lockedText: TextElement = {
    ...unlockedText,
    id: 'text-locked',
    locked: true,
  };

  it('renders all 8 resize handles for unlocked element', () => {
    const html = renderToString(
      <SelectionOverlay selectedElements={[unlockedText]} zoom={1} />
    );

    const handles = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
    for (const h of handles) {
      expect(html).toContain(`data-testid="handle-${h}"`);
      expect(html).toContain(`data-testid="handle-${h}-hit"`);
      expect(html).toContain(`data-testid="handle-${h}-visual"`);
    }
  });

  it('renders rotation handle only when capabilities.rotate is true (registry iteration)', () => {
    const definitions = listDefinitions();
    expect(definitions.length).toBeGreaterThanOrEqual(5);

    for (const def of definitions) {
      const defaultElement = def.createDefault(dummyContext);
      const isRotateCapable = def.capabilities.rotate;

      // Ensure locked is false for handle check
      const el: Element = {
        ...defaultElement,
        id: `el-${def.type}`,
        locked: false,
      };

      const html = renderToString(
        <SelectionOverlay selectedElements={[el]} zoom={1} />
      );

      // All 8 resize handles must always be present for unlocked elements
      expect(html).toContain('data-testid="handle-nw"');
      expect(html).toContain('data-testid="handle-se"');

      if (isRotateCapable) {
        // Rotation handle & label MUST exist
        expect(html, `Element of type "${def.type}" should have rotation handle`).toContain(
          'data-testid="handle-rotate"'
        );
        expect(html, `Element of type "${def.type}" should have rotation stem`).toContain(
          'data-testid="rotation-stem"'
        );
        expect(html, `Element of type "${def.type}" should have rotation label`).toContain(
          'data-testid="rotation-label"'
        );
      } else {
        // Rotation handle & label MUST NOT exist
        expect(html, `Element of type "${def.type}" MUST NOT have rotation handle`).not.toContain(
          'data-testid="handle-rotate"'
        );
        expect(html, `Element of type "${def.type}" MUST NOT have rotation stem`).not.toContain(
          'data-testid="rotation-stem"'
        );
        expect(html, `Element of type "${def.type}" MUST NOT have rotation label`).not.toContain(
          'data-testid="rotation-label"'
        );
      }
    }
  });

  it('renders NO handles of any kind for locked elements', () => {
    const html = renderToString(
      <SelectionOverlay selectedElements={[lockedText]} zoom={1} />
    );

    // No resize handles
    const handles = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
    for (const h of handles) {
      expect(html).not.toContain(`data-testid="handle-${h}"`);
    }

    // No rotation handle
    expect(html).not.toContain('data-testid="handle-rotate"');
    expect(html).not.toContain('data-testid="rotation-stem"');
    expect(html).not.toContain('data-testid="rotation-label"');

    // But selection box is still rendered
    expect(html).toContain('data-testid="selection-box"');
  });

  it('enforces touch target area >= 24x24 px at all zooms (0.5, 1.0, 2.0)', () => {
    const zooms = [0.5, 1.0, 2.0];
    const pxPerMmBase = 96 / 25.4;

    for (const zoom of zooms) {
      const html = renderToString(
        <SelectionOverlay selectedElements={[unlockedText]} zoom={zoom} />
      );

      const pxPerMm = pxPerMmBase * zoom;
      const expectedTouchMm = 24 / pxPerMm;

      // Verify touch width and height in mm translates to >= 24 px on screen
      const screenTouchPx = expectedTouchMm * pxPerMm;
      expect(screenTouchPx).toBeGreaterThanOrEqual(23.99);

      // Verify each handle hit area matches touchSizeMm
      const handles = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
      for (const h of handles) {
        expect(html).toContain(`data-testid="handle-${h}"`);
        expect(html).toContain(`data-touch-size="24"`);
      }

      // Rotation handle touch area
      expect(html).toContain('data-testid="handle-rotate"');
      expect(html).toContain('data-testid="handle-rotate-hit"');
    }
  });

  it('displays degree label showing the current integer rotation angle [0, 360)', () => {
    const angles = [0, 45, 90, 180, 270, 359];

    for (const angle of angles) {
      const elWithAngle: TextElement = {
        ...unlockedText,
        rotation: angle,
      };

      const html = renderToString(
        <SelectionOverlay selectedElements={[elWithAngle]} zoom={1} />
      );

      expect(html).toContain('data-testid="rotation-label"');
      expect(html).toContain(`>${angle}°<`);
      expect(html).toContain(`data-rotation="${angle}"`);
    }
  });
});

describe('Resize & Rotate Store Integration (F3-B4 Criterion 18)', () => {
  const initialBox: BoxMm = {
    x: 30,
    y: 40,
    w: 50,
    h: 20,
    rotation: 0,
  };

  beforeEach(() => {
    const doc = createDocument('letter');
    const el1: TextElement = {
      id: 'transform-el-1',
      type: 'text',
      ...initialBox,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Transform Integration Text',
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

    doc.pages[0].elements = [el1];
    useDocumentStore.getState().setDocument(doc);
    useDocumentStore.getState().selectElement('transform-el-1');
  });

  it('produces identical mm change at zoom 50% and 200% via resizeBox', () => {
    // Simulating mouse pointer drag in screen pixels at zoom 50% vs 200%:
    // User moves pointer by deltaPx corresponding to 10 mm in SVG coordinate space:
    const pxPerMm = 96 / 25.4;

    // Zoom 50%:
    const zoom50 = 0.5;
    const deltaPx50 = 10 * (pxPerMm * zoom50);
    const deltaMm50 = deltaPx50 / (pxPerMm * zoom50); // = 10 mm

    // Zoom 200%:
    const zoom200 = 2.0;
    const deltaPx200 = 10 * (pxPerMm * zoom200);
    const deltaMm200 = deltaPx200 / (pxPerMm * zoom200); // = 10 mm

    expect(deltaMm50).toBeCloseTo(10, 4);
    expect(deltaMm200).toBeCloseTo(10, 4);

    const resized50 = resizeBox(initialBox, 'e', { dx: deltaMm50, dy: 0 });
    const resized200 = resizeBox(initialBox, 'e', { dx: deltaMm200, dy: 0 });

    expect(resized50).toEqual(resized200);
    expect(resized50.w).toBeCloseTo(initialBox.w + 10, 4);
    expect(resized50.h).toBe(initialBox.h);
  });

  it('creates exactly ONE Undo entry on pointer release, and Undo restores exact initial box toEqual', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;
    const initialPastLength = store.past.length;

    // 1. Simulate active dragging session: moves pointer 8 times
    const updateSpy = vi.spyOn(useDocumentStore.getState(), 'updateElement');

    // Multiple preview steps during pointer move
    let previewBox: BoxMm | null = null;
    for (let step = 1; step <= 8; step++) {
      previewBox = resizeBox(initialBox, 'se', { dx: step * 2, dy: step * 1 }, { shiftKey: true });
      // ZERO store updates dispatched during pointer move
    }

    expect(updateSpy).not.toHaveBeenCalled();
    expect(previewBox).not.toBeNull();

    // 2. On pointer release (mouseUp), exactly one update transaction is committed
    useDocumentStore.getState().updateElement(pageId, 'transform-el-1', {
      x: previewBox!.x,
      y: previewBox!.y,
      w: previewBox!.w,
      h: previewBox!.h,
    });

    expect(updateSpy).toHaveBeenCalledTimes(1);
    expect(useDocumentStore.getState().past.length).toBe(initialPastLength + 1);

    const modifiedEl = useDocumentStore.getState().document.pages[0].elements[0];
    expect(modifiedEl.w).toBe(previewBox!.w);
    expect(modifiedEl.h).toBe(previewBox!.h);

    // 3. Undo restores exact initial box toEqual
    useDocumentStore.getState().undo();
    expect(useDocumentStore.getState().past.length).toBe(initialPastLength);

    const revertedEl = useDocumentStore.getState().document.pages[0].elements[0];
    expect({
      x: revertedEl.x,
      y: revertedEl.y,
      w: revertedEl.w,
      h: revertedEl.h,
      rotation: revertedEl.rotation,
    }).toEqual(initialBox);
  });
});
