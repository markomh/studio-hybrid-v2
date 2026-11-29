import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../../src/store/documentStore';
import { createDocument, TextElement, margins, getElementBounds } from '@studio-hybrid/core';

function createTestDoc() {
  const doc = createDocument('6x9');
  doc.meta.bleedMm = 3.175;
  doc.pages = [];

  for (let i = 1; i <= 24; i++) {
    const textEl: TextElement = {
      id: `text-${i}`,
      type: 'text',
      x: 30,
      y: 30,
      w: 80,
      h: 20,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: `Halaman ${i} Konten Kustom`,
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

    doc.pages.push({
      id: `p-${i}`,
      role: i === 1 ? 'cover' : 'body',
      elements: [textEl],
    });
  }

  return doc;
}

describe('F4-4 preflight issue fix actions and undo integrity', () => {
  beforeEach(() => {
    const doc = createTestDoc();
    useDocumentStore.getState().setDocument(doc);
  });

  it('moveIntoSafeZone places element completely inside safe margins (+/- 0.01 mm) with single Undo entry', () => {
    // Page 2: text-2 starts breaching left safe margin (x = 2mm, whereas leftMargin = 12.7mm)
    useDocumentStore.getState().updateElement('p-2', 'text-2', { x: 2 });
    // Clear past history to measure fix entry cleanly
    useDocumentStore.setState({ past: [], future: [] });

    const result = useDocumentStore.getState().runPreflight();
    const issue = result.issues.find(
      (i) => i.code === 'outside_safe_zone' && i.elementId === 'text-2'
    );
    expect(issue).toBeDefined();
    expect(issue?.fix?.kind).toBe('moveIntoSafeZone');

    const pastBefore = useDocumentStore.getState().past.length;

    // Apply the fix
    useDocumentStore.getState().fixPreflightIssue(issue!);

    // 1. Single Undo entry check
    const pastAfter = useDocumentStore.getState().past.length;
    expect(pastAfter - pastBefore).toBe(1);

    // 2. Element bounds inside safe margin check
    const doc = useDocumentStore.getState().document;
    const pageIndex = doc.pages.findIndex((p) => p.id === 'p-2');
    const page = doc.pages[pageIndex];
    const fixedEl = page.elements.find((e) => e.id === 'text-2')!;
    const bounds = getElementBounds(fixedEl);
    const pageMargins = margins(doc, pageIndex);
    const trimW = doc.meta.trim.widthMm;
    const trimH = doc.meta.trim.heightMm;

    const safeMinX = pageMargins.leftMm;
    const safeMaxX = trimW - pageMargins.rightMm;
    const safeMinY = pageMargins.topMm;
    const safeMaxY = trimH - pageMargins.bottomMm;

    expect(bounds.x).toBeGreaterThanOrEqual(safeMinX - 0.01);
    expect(bounds.x + bounds.w).toBeLessThanOrEqual(safeMaxX + 0.01);
    expect(bounds.y).toBeGreaterThanOrEqual(safeMinY - 0.01);
    expect(bounds.y + bounds.h).toBeLessThanOrEqual(safeMaxY + 0.01);

    // 3. Undo restores original breaching position
    useDocumentStore.getState().undo();
    const undoneEl = useDocumentStore
      .getState()
      .document.pages[pageIndex].elements.find((e) => e.id === 'text-2')!;
    expect(undoneEl.x).toBe(2);

    // 4. Redo restores fixed position
    useDocumentStore.getState().redo();
    const redoneEl = useDocumentStore
      .getState()
      .document.pages[pageIndex].elements.find((e) => e.id === 'text-2')!;
    expect(redoneEl.x).toBe(fixedEl.x);
  });

  it('removeElement deletes the offending element with single Undo entry and Undo restores it', () => {
    // Add placeholder element on page 2
    const placeholderEl: TextElement = {
      id: 'placeholder-txt',
      type: 'text',
      x: 30,
      y: 30,
      w: 80,
      h: 20,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Judul Halaman', // palette default template
      placeholder: true,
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
    useDocumentStore.getState().addElement('p-2', placeholderEl);
    useDocumentStore.setState({ past: [], future: [] });

    const result = useDocumentStore.getState().runPreflight();
    const issue = result.issues.find(
      (i) => i.code === 'placeholder_text' && i.elementId === 'placeholder-txt'
    );
    expect(issue).toBeDefined();
    expect(issue?.fix?.kind).toBe('removeElement');

    const pastBefore = useDocumentStore.getState().past.length;

    // Apply the fix
    useDocumentStore.getState().fixPreflightIssue(issue!);

    // 1. Single Undo entry
    const pastAfter = useDocumentStore.getState().past.length;
    expect(pastAfter - pastBefore).toBe(1);

    // 2. Element deleted
    const page = useDocumentStore.getState().document.pages.find((p) => p.id === 'p-2')!;
    expect(page.elements.some((e) => e.id === 'placeholder-txt')).toBe(false);

    // 3. Undo restores element
    useDocumentStore.getState().undo();
    const restoredPage = useDocumentStore.getState().document.pages.find((p) => p.id === 'p-2')!;
    expect(restoredPage.elements.some((e) => e.id === 'placeholder-txt')).toBe(true);
  });
});
