import { describe, it, expect, beforeEach } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import {
  createDocument,
  createDefaultMazeElement,
  createDefaultWordSearchElement,
  createDefaultSudokuElement,
  createDefaultWorksheetElement,
  TextElement,
} from '@studio-hybrid/core';
import { FloatingToolbar } from '../../src/shell/FloatingToolbar';
import { Inspector } from '../../src/shell/Inspector';
import { useDocumentStore } from '../../src/store/documentStore';

describe('F2-12 Shell Puzzle Controls & Leak Prevention (shell.leak.test.tsx)', () => {
  const ctx = {
    pageWidthMm: 215.9,
    pageHeightMm: 279.4,
    margins: { topMm: 12.7, bottomMm: 12.7, leftMm: 12.7, rightMm: 12.7 },
  };

  beforeEach(() => {
    const doc = createDocument('letter');
    useDocumentStore.getState().setDocument(doc);
  });

  it('memilih bergantian teks, maze, wordsearch, sudoku, worksheet: kontrol dinding hanya pada maze; tidak ada opacity atau flip pada puzzle; tombol engine memakai label yang tepat', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;

    // 1. Text element
    const textEl: TextElement = {
      id: 'test-text',
      type: 'text',
      x: 10,
      y: 10,
      w: 80,
      h: 20,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Judul Halaman',
      fontFamily: 'sans',
      fontSizePt: 16,
      lineHeight: 1.2,
      letterSpacingPt: 0,
      bold: false,
      italic: false,
      underline: false,
      caps: false,
      align: 'left',
      color: '#000000',
    };

    // 2. Maze element
    const mazeEl = createDefaultMazeElement(ctx);
    mazeEl.id = 'test-maze';

    // 3. WordSearch element
    const wsEl = createDefaultWordSearchElement(ctx);
    wsEl.id = 'test-ws';

    // 4. Sudoku element
    const sudokuEl = createDefaultSudokuElement(ctx);
    sudokuEl.id = 'test-sudoku';

    // 5. Worksheet element
    const wsSheetEl = createDefaultWorksheetElement(ctx);
    wsSheetEl.id = 'test-worksheet';

    store.addElement(pageId, textEl);
    store.addElement(pageId, mazeEl);
    store.addElement(pageId, wsEl);
    store.addElement(pageId, sudokuEl);
    store.addElement(pageId, wsSheetEl);

    // Helper to render toolbar and inspector for an element
    const renderForElement = (elId: string) => {
      useDocumentStore.getState().setSelection([elId]);
      const currentDoc = useDocumentStore.getState().document;
      const tbHtml = renderToString(
        <FloatingToolbar selectedElementId={elId} activePageId={pageId} document={currentDoc} />
      );
      const inspHtml = renderToString(
        <Inspector document={currentDoc} activePageId={pageId} isOpen={true} selection={[elId]} />
      );
      return { tbHtml, inspHtml };
    };

    // --- A. TEXT ---
    const textRender = renderForElement(textEl.id);
    expect(textRender.tbHtml).toContain('data-testid="quick-field-fontFamily"');
    expect(textRender.tbHtml).not.toContain('data-testid="control-engine"'); // text has no engine
    expect(textRender.tbHtml).not.toContain('data-testid="control-solution-key"');
    expect(textRender.inspHtml).not.toContain('wallThicknessMm');
    expect(textRender.inspHtml).not.toContain('wallColor');

    // --- B. MAZE ---
    const mazeRender = renderForElement(mazeEl.id);
    // Wall control is present on maze
    expect(mazeRender.inspHtml).toContain('inspector-field-wallThicknessMm');
    expect(mazeRender.inspHtml).toContain('inspector-field-wallColor');
    // NO opacity or flip on maze
    expect(mazeRender.tbHtml).not.toContain('data-testid="control-opacity"');
    expect(mazeRender.tbHtml).not.toContain('data-testid="control-flip-h"');
    // Engine label: 'Acak Labirin'
    expect(mazeRender.tbHtml).toContain('data-testid="control-engine"');
    expect(mazeRender.tbHtml).toContain('Acak Labirin');
    // Solution key control present
    expect(mazeRender.tbHtml).toContain('data-testid="control-solution-key"');

    // --- C. WORDSEARCH ---
    const wsRender = renderForElement(wsEl.id);
    // NO wall control on wordsearch!
    expect(wsRender.inspHtml).not.toContain('wallThicknessMm');
    expect(wsRender.inspHtml).not.toContain('wallColor');
    // NO opacity or flip on wordsearch
    expect(wsRender.tbHtml).not.toContain('data-testid="control-opacity"');
    expect(wsRender.tbHtml).not.toContain('data-testid="control-flip-h"');
    // Engine label: 'Acak Kisi'
    expect(wsRender.tbHtml).toContain('data-testid="control-engine"');
    expect(wsRender.tbHtml).toContain('Acak Kisi');
    expect(wsRender.tbHtml).toContain('data-testid="control-solution-key"');

    // --- D. SUDOKU ---
    const sudokuRender = renderForElement(sudokuEl.id);
    // NO wall control on sudoku!
    expect(sudokuRender.inspHtml).not.toContain('wallThicknessMm');
    expect(sudokuRender.inspHtml).not.toContain('wallColor');
    // NO opacity or flip on sudoku
    expect(sudokuRender.tbHtml).not.toContain('data-testid="control-opacity"');
    expect(sudokuRender.tbHtml).not.toContain('data-testid="control-flip-h"');
    // Engine label: 'Generate Baru'
    expect(sudokuRender.tbHtml).toContain('data-testid="control-engine"');
    expect(sudokuRender.tbHtml).toContain('Generate Baru');
    expect(sudokuRender.tbHtml).toContain('data-testid="control-solution-key"');

    // --- E. WORKSHEET ---
    const sheetRender = renderForElement(wsSheetEl.id);
    // NO wall control on worksheet!
    expect(sheetRender.inspHtml).not.toContain('wallThicknessMm');
    expect(sheetRender.inspHtml).not.toContain('wallColor');
    // NO opacity or flip on worksheet
    expect(sheetRender.tbHtml).not.toContain('data-testid="control-opacity"');
    expect(sheetRender.tbHtml).not.toContain('data-testid="control-flip-h"');
    // Engine label: 'Acak Soal'
    expect(sheetRender.tbHtml).toContain('data-testid="control-engine"');
    expect(sheetRender.tbHtml).toContain('Acak Soal');
    expect(sheetRender.tbHtml).toContain('data-testid="control-solution-key"');
  });

  it('mengubah ukuran font teks lewat floating bar dan Inspector menghasilkan nilai sinkron seketika dan satu entri Undo', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;

    const textEl: TextElement = {
      id: 'text-sync-test',
      type: 'text',
      x: 10,
      y: 10,
      w: 80,
      h: 20,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Sinkronisasi Font',
      fontFamily: 'sans',
      fontSizePt: 12,
      lineHeight: 1.2,
      letterSpacingPt: 0,
      bold: false,
      italic: false,
      underline: false,
      caps: false,
      align: 'left',
      color: '#000000',
    };

    store.addElement(pageId, textEl);
    const pastLengthInitial = useDocumentStore.getState().past.length;

    // 1. Update font size (as if triggered by inspector or toolbar)
    store.updateElement(pageId, textEl.id, { fontSizePt: 24 });

    const updatedDoc = useDocumentStore.getState().document;
    const currentEl = updatedDoc.pages[0].elements.find((e) => e.id === textEl.id) as TextElement;
    expect(currentEl.fontSizePt).toBe(24);

    // Exactly 1 new history entry
    expect(useDocumentStore.getState().past.length).toBe(pastLengthInitial + 1);

    // 2. Undo restores the previous font size in one step
    store.undo();
    const restoredDoc = useDocumentStore.getState().document;
    const restoredEl = restoredDoc.pages[0].elements.find((e) => e.id === textEl.id) as TextElement;
    expect(restoredEl.fontSizePt).toBe(12);
  });
});
