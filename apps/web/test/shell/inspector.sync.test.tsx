// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createDocument, createDefaultTextElement, type TextElement } from '@studio-hybrid/core';
import { FloatingToolbar } from '../../src/shell/FloatingToolbar';
import { Inspector } from '../../src/shell/Inspector';
import { useDocumentStore } from '../../src/store/documentStore';

describe('F5-1g inspector sync', () => {
  beforeEach(() => useDocumentStore.getState().setDocument(createDocument('letter')));
  afterEach(cleanup);

  it('keeps toolbar and Inspector font size synchronized with one Undo each', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;
    const text = createDefaultTextElement({ pageWidthMm: 215.9, pageHeightMm: 279.4, margins: { topMm: 12.7, bottomMm: 12.7, leftMm: 12.7, rightMm: 12.7 } }) as TextElement;
    text.fontSizePt = 14;
    store.addElement(pageId, text);
    store.setSelection([text.id]);

    const View = () => {
      const doc = useDocumentStore((state) => state.document);
      return (
        <>
          <FloatingToolbar selectedElementId={text.id} selectedIds={[text.id]} activePageId={pageId} />
          <Inspector document={doc} activePageId={pageId} isOpen={true} selection={[text.id]} />
        </>
      );
    };

    render(<View />);
    const toolbarFont = screen.getByTestId('quick-field-fontSizePt') as HTMLInputElement;
    const pastBeforeToolbar = useDocumentStore.getState().past.length;
    fireEvent.change(toolbarFont, { target: { value: '18' } });
    expect(useDocumentStore.getState().past.length).toBe(pastBeforeToolbar + 1);

    const inspectorFont = screen.getByTestId('inspector-field-fontSizePt') as HTMLInputElement;
    expect(inspectorFont).toHaveValue('18');

    const pastBeforeInspector = useDocumentStore.getState().past.length;
    fireEvent.pointerDown(inspectorFont);
    fireEvent.change(inspectorFont, { target: { value: '22' } });
    fireEvent.pointerUp(inspectorFont);
    expect(useDocumentStore.getState().document.pages[0].elements[0]).toMatchObject({ fontSizePt: 22 });
    expect((screen.getByTestId('quick-field-fontSizePt') as HTMLInputElement).value).toBe('22');
    expect(useDocumentStore.getState().past.length).toBe(pastBeforeInspector + 1);
  });
});
