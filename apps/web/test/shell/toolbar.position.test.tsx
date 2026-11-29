// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, screen, cleanup } from '@testing-library/react';
import { createDocument, createDefaultTextElement } from '@studio-hybrid/core';
import { FloatingToolbar } from '../../src/shell/FloatingToolbar';
import { useDocumentStore } from '../../src/store/documentStore';

describe('FloatingToolbar Position Popover (Align & Distribute)', () => {
  const ctx = {
    pageWidthMm: 215.9,
    pageHeightMm: 279.4,
    margins: { topMm: 12.7, bottomMm: 12.7, leftMm: 12.7, rightMm: 12.7 },
  };

  beforeEach(() => {
    const doc = createDocument('letter');
    useDocumentStore.getState().setDocument(doc);
  });

  afterEach(() => {
    cleanup();
  });

  it('opens Position popover on click, switches Safe Margin / Page target, aligns with 1 Undo, and closes on Escape', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;
    const el = { ...createDefaultTextElement(ctx), id: 'el-pos', x: 40, y: 40, w: 60, h: 20 };
    store.addElement(pageId, el);
    store.setSelection([el.id]);

    render(<FloatingToolbar selectedElementId={el.id} selectedIds={[el.id]} activePageId={pageId} />);

    fireEvent.click(screen.getByTestId('toolbar-btn-position'));
    expect(screen.getByTestId('position-popover')).toBeInTheDocument();
    expect(screen.getByTestId('align-target-safe-margin')).toHaveAttribute('aria-checked', 'true');

    // Switch to page trim and align left
    fireEvent.click(screen.getByTestId('align-target-page'));
    expect(screen.getByTestId('align-target-page')).toHaveAttribute('aria-checked', 'true');

    const pastBefore = useDocumentStore.getState().past.length;
    fireEvent.click(screen.getByTestId('align-btn-left'));
    expect(useDocumentStore.getState().past.length).toBe(pastBefore + 1);
    expect(useDocumentStore.getState().document.pages[0].elements[0].x).toBe(0);

    // Escape closes popover
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('position-popover')).not.toBeInTheDocument();
  });

  it('defaults multi-selection target to selection and enables distribute for 3+ items', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;
    const t1 = { ...createDefaultTextElement(ctx), id: 'm1', x: 20, y: 20, w: 20, h: 20 };
    const t2 = { ...createDefaultTextElement(ctx), id: 'm2', x: 50, y: 50, w: 20, h: 20 };
    const t3 = { ...createDefaultTextElement(ctx), id: 'm3', x: 120, y: 90, w: 20, h: 20 };
    store.addElement(pageId, t1);
    store.addElement(pageId, t2);
    store.addElement(pageId, t3);
    store.setSelection(['m1', 'm2', 'm3']);

    render(<FloatingToolbar selectedElementId="m1" selectedIds={['m1', 'm2', 'm3']} activePageId={pageId} />);

    fireEvent.click(screen.getByTestId('toolbar-btn-position'));
    expect(screen.getByTestId('align-target-selection')).toHaveAttribute('aria-checked', 'true');

    const pastBefore = useDocumentStore.getState().past.length;
    fireEvent.click(screen.getByTestId('distribute-btn-horizontal'));
    expect(useDocumentStore.getState().past.length).toBe(pastBefore + 1);
    // m1 (20..40), m2 (w=20), m3 (120..140) -> span 120, occupied 60, gap 30 -> m2.x = 70
    expect(useDocumentStore.getState().document.pages[0].elements[1].x).toBeCloseTo(70, 4);
  });

  it('adapts position popover horizontal alignment near left, center, and right workspace edges', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;
    const el = { ...createDefaultTextElement(ctx), id: 'el-edge', x: 10, y: 10, w: 40, h: 20 };
    store.addElement(pageId, el);
    store.setSelection([el.id]);

    const workspace = window.document.createElement('div');
    workspace.setAttribute('data-testid', 'shell-canvas-workspace');
    workspace.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 700, height: 600, right: 700, bottom: 600, x: 0, y: 0, toJSON: () => {} } as DOMRect);

    const elemNode = window.document.createElement('div');
    elemNode.setAttribute('data-element-id', el.id);
    let currentElLeft = 20;
    elemNode.getBoundingClientRect = () =>
      ({
        left: currentElLeft,
        top: 120,
        width: 40,
        height: 20,
        right: currentElLeft + 40,
        bottom: 140,
        x: currentElLeft,
        y: 120,
        toJSON: () => {},
      } as DOMRect);

    workspace.appendChild(elemNode);
    window.document.body.appendChild(workspace);

    const { rerender } = render(
      <FloatingToolbar selectedElementId={el.id} selectedIds={[el.id]} activePageId={pageId} zoom={1} />
    );
    const toolbar = screen.getByTestId('floating-toolbar');
    toolbar.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 220, height: 44, right: 220, bottom: 44, x: 0, y: 0, toJSON: () => {} } as DOMRect);

    // Trigger resize at left edge
    currentElLeft = 20;
    fireEvent(window, new Event('resize'));
    fireEvent.click(screen.getByTestId('toolbar-btn-position'));
    expect(screen.getByTestId('position-popover').className).toContain('left-0');

    // Move near right edge (workspace width = 700, toolbar right near 692)
    currentElLeft = 640;
    fireEvent(window, new Event('resize'));
    expect(screen.getByTestId('position-popover').className).toContain('right-0');

    // Move to center
    currentElLeft = 330;
    fireEvent(window, new Event('resize'));
    rerender(<FloatingToolbar selectedElementId={el.id} selectedIds={[el.id]} activePageId={pageId} zoom={1} />);
    expect(screen.getByTestId('position-popover').className).toContain('left-1/2');

    workspace.remove();
  });
});
