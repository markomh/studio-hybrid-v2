// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { render, fireEvent, screen, cleanup } from '@testing-library/react';
import {
  createDocument,
  createDefaultMazeElement,
  createDefaultWordSearchElement,
  createDefaultTextElement,
} from '@studio-hybrid/core';
import { Inspector } from '../../src/shell/Inspector';
import { useDocumentStore } from '../../src/store/documentStore';

describe('Inspector Schema Grouping, Transform X/Y/W/H, & Multi-Select (F3-B2)', () => {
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

  it('renders Basic group open by default and Advanced group with toggle', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;

    const maze = createDefaultMazeElement(ctx);
    store.addElement(pageId, maze);
    store.setSelection([maze.id]);

    const html = renderToString(
      <Inspector
        document={useDocumentStore.getState().document}
        activePageId={pageId}
        isOpen={true}
        selection={[maze.id]}
      />
    );

    expect(html).toContain('data-testid="inspector-group-basic"');
    expect(html).toContain('Pengaturan Dasar');
    expect(html).toContain('data-testid="inspector-field-rows"');
    expect(html).toContain('data-testid="inspector-field-cols"');
    expect(html).toContain('data-testid="inspector-field-algorithm"');
    expect(html).toContain('data-testid="inspector-field-wallThicknessMm"');
    expect(html).toContain('data-testid="inspector-field-wallColor"');

    expect(html).toContain('data-testid="inspector-group-advanced"');
    expect(html).toContain('data-testid="inspector-toggle-advanced"');
    expect(html).toContain('Pengaturan Lanjutan');

    expect(html).not.toContain('data-testid="inspector-field-solutionColor"');
  });

  it('renders localized select option labels using t(opt.labelKey) instead of raw keys', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;
    const textEl = createDefaultTextElement(ctx);
    store.addElement(pageId, textEl);
    store.setSelection([textEl.id]);

    const html = renderToString(
      <Inspector
        document={useDocumentStore.getState().document}
        activePageId={pageId}
        isOpen={true}
        selection={[textEl.id]}
      />
    );

    expect(html).toContain('Sans Serif');
    expect(html).toContain('Rata Kiri');
    expect(html).toContain('Rata Tengah');
    expect(html).toContain('Rata Kanan');
    expect(html).not.toContain('>align.left<');
    expect(html).not.toContain('>fonts.sans<');
  });

  it('commits X/Y/W/H in Lanjutan on Enter/blur, rejects invalid dimensions, and commits slider once on release', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;
    const textEl = createDefaultTextElement(ctx);
    textEl.x = 20;
    textEl.w = 80;
    textEl.fontSizePt = 14;
    store.addElement(pageId, textEl);
    store.setSelection([textEl.id]);

    const Wrapper = () => {
      const doc = useDocumentStore((s) => s.document);
      return <Inspector document={doc} activePageId={pageId} isOpen={true} selection={[textEl.id]} />;
    };

    render(<Wrapper />);

    // Open Lanjutan
    fireEvent.click(screen.getByTestId('inspector-toggle-advanced'));
    const xInput = screen.getByTestId('inspector-field-x') as HTMLInputElement;
    const wInput = screen.getByTestId('inspector-field-w') as HTMLInputElement;

    const pastBefore = useDocumentStore.getState().past.length;

    // Typing alone does not commit
    fireEvent.change(xInput, { target: { value: '55' } });
    expect(useDocumentStore.getState().past.length).toBe(pastBefore);

    // Pressing Enter commits with 1 Undo entry
    fireEvent.keyDown(xInput, { key: 'Enter' });
    expect(useDocumentStore.getState().document.pages[0].elements[0].x).toBe(55);
    expect(useDocumentStore.getState().past.length).toBe(pastBefore + 1);

    // Invalid dimension (w = 0) rejected without changing doc or adding history
    fireEvent.change(wInput, { target: { value: '0' } });
    fireEvent.blur(wInput);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(useDocumentStore.getState().document.pages[0].elements[0].w).toBe(80);
    expect(useDocumentStore.getState().past.length).toBe(pastBefore + 1);

    // Slider: 3 movements between pointerDown and pointerUp produce exactly 1 Undo entry
    const fontSlider = screen.getByTestId('inspector-field-fontSizePt');
    const pastBeforeSlide = useDocumentStore.getState().past.length;
    fireEvent.pointerDown(fontSlider);
    fireEvent.change(fontSlider, { target: { value: '18' } });
    fireEvent.change(fontSlider, { target: { value: '20' } });
    fireEvent.change(fontSlider, { target: { value: '24' } });
    expect(useDocumentStore.getState().past.length).toBe(pastBeforeSlide);
    fireEvent.pointerUp(fontSlider);
    expect(useDocumentStore.getState().past.length).toBe(pastBeforeSlide + 1);
    expect((useDocumentStore.getState().document.pages[0].elements[0] as typeof textEl).fontSizePt).toBe(24);

    // Releasing pointer outside input (via global window pointerUp) also flushes commit once
    fireEvent.pointerDown(fontSlider);
    fireEvent.change(fontSlider, { target: { value: '28' } });
    expect(useDocumentStore.getState().past.length).toBe(pastBeforeSlide + 1);
    fireEvent.pointerUp(window);
    expect(useDocumentStore.getState().past.length).toBe(pastBeforeSlide + 2);
    expect((useDocumentStore.getState().document.pages[0].elements[0] as typeof textEl).fontSizePt).toBe(28);

    // Reset basic returns fontSizePt to default (14) with 1 Undo entry
    const pastBeforeReset = useDocumentStore.getState().past.length;
    fireEvent.click(screen.getByTestId('inspector-reset-basic'));
    expect(useDocumentStore.getState().past.length).toBe(pastBeforeReset + 1);
    expect((useDocumentStore.getState().document.pages[0].elements[0] as typeof textEl).fontSizePt).toBe(14);
  });

  it('displays multi-selection mode ("N objek dipilih") with align & distribute controls', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;
    const t1 = { ...createDefaultTextElement(ctx), id: 't1', x: 20, y: 20 };
    const t2 = { ...createDefaultTextElement(ctx), id: 't2', x: 60, y: 50 };
    const t3 = { ...createDefaultTextElement(ctx), id: 't3', x: 110, y: 90 };
    store.addElement(pageId, t1);
    store.addElement(pageId, t2);
    store.addElement(pageId, t3);
    store.setSelection(['t1', 't2', 't3']);

    const Wrapper = () => {
      const doc = useDocumentStore((s) => s.document);
      return <Inspector document={doc} activePageId={pageId} isOpen={true} selection={['t1', 't2', 't3']} />;
    };

    render(<Wrapper />);
    expect(screen.getByTestId('inspector-header-title')).toHaveTextContent('3 objek dipilih');
    expect(screen.getByTestId('inspector-multi-selection')).toBeInTheDocument();
    expect(screen.getByTestId('align-btn-left')).toBeInTheDocument();
    expect(screen.getByTestId('distribute-btn-horizontal')).not.toBeDisabled();

    fireEvent.click(screen.getByTestId('align-btn-left'));
    const els = useDocumentStore.getState().document.pages[0].elements;
    expect(els.map((e) => e.x)).toEqual([20, 20, 20]);
  });

  it('updates puzzle nested params correctly through store actions', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;

    const ws = createDefaultWordSearchElement(ctx);
    store.addElement(pageId, ws);

    store.updateElement(pageId, ws.id, {
      params: {
        ...ws.params!,
        size: 16,
      },
    });

    const updated = useDocumentStore.getState().document.pages[0].elements.find(
      (e) => e.id === ws.id
    ) as typeof ws;

    expect(updated.params?.size).toBe(16);
  });
});
