import { describe, it, expect } from 'vitest';
import {
  createDocument,
  createDefaultMazeElement,
  createDefaultSudokuElement,
  createDefaultWordSearchElement,
  createDefaultWorksheetElement,
  generateSolutionsPages,
  applySolutionsSection,
  layout,
  DocumentSchema,
  PuzzleElement,
  TextElement,
} from '../src';

describe('F2-10 Kunci Jawaban yang Diturunkan (Derived Solutions)', () => {
  it('N puzzle menghasilkan ceil(N/4) halaman solusi, tiap elemen memuat mirrorOf yang valid', () => {
    const doc = createDocument('letter');
    const ctx = {
      pageWidthMm: 215.9,
      pageHeightMm: 279.4,
      margins: { topMm: 12.7, bottomMm: 12.7, leftMm: 12.7, rightMm: 12.7 },
    };

    // Add 5 puzzles across pages: page 1 has 2, page 2 has 3
    const p1 = createDefaultMazeElement(ctx);
    const p2 = createDefaultSudokuElement(ctx);
    doc.pages[0].elements.push(p1, p2);

    const page2Id = 'page-2';
    const p3 = createDefaultWordSearchElement(ctx);
    const p4 = createDefaultWorksheetElement(ctx);
    const p5 = createDefaultMazeElement(ctx);
    doc.pages.push({
      id: page2Id,
      role: 'body',
      elements: [p3, p4, p5],
    });

    const solutionPages = generateSolutionsPages(doc);

    // 5 puzzles -> ceil(5 / 4) = 2 solution pages
    expect(solutionPages.length).toBe(2);
    expect(solutionPages[0].role).toBe('solutions');
    expect(solutionPages[1].role).toBe('solutions');

    // Page 1 should contain 4 solutions, page 2 should contain 1 solution
    const puzzlesInPage1 = solutionPages[0].elements.filter((e) => e.type === 'puzzle') as PuzzleElement[];
    const puzzlesInPage2 = solutionPages[1].elements.filter((e) => e.type === 'puzzle') as PuzzleElement[];

    expect(puzzlesInPage1.length).toBe(4);
    expect(puzzlesInPage2.length).toBe(1);

    // Check mirrorOf points to valid source pages & elements
    const allMirrored = [...puzzlesInPage1, ...puzzlesInPage2];
    const sourceIds = [p1.id, p2.id, p3.id, p4.id, p5.id];
    allMirrored.forEach((solEl, idx) => {
      expect(solEl.mirrorOf).toBeDefined();
      expect(solEl.mirrorOf?.elementId).toBe(sourceIds[idx]);
      expect(solEl.showSolution).toBe(true);
      // Ensure params and seed are NOT copied directly
      expect(solEl.params).toBeUndefined();
      expect(solEl.seed).toBeUndefined();
    });
  });

  it('Mengubah seed puzzle sumber mengubah layout solusi tanpa aksi lain', () => {
    const doc = createDocument('letter');
    const ctx = {
      pageWidthMm: 215.9,
      pageHeightMm: 279.4,
      margins: { topMm: 12.7, bottomMm: 12.7, leftMm: 12.7, rightMm: 12.7 },
    };

    const maze = createDefaultMazeElement(ctx);
    maze.seed = 100;
    doc.pages[0].elements.push(maze);

    const docWithSolutions = applySolutionsSection(doc);
    const solPage = docWithSolutions.pages.find((p) => p.role === 'solutions')!;
    expect(solPage).toBeDefined();

    // 1. Initial layout of solution page
    const layout1 = layout(docWithSolutions, solPage.id);
    const pathPrimitives1 = layout1.primitives.filter((p) => p.kind === 'path');
    expect(pathPrimitives1.length).toBeGreaterThan(0);
    const path1D = (pathPrimitives1[0] as { d: string }).d;

    // 2. Change seed of source maze on page 1 without touching solution page
    const sourceMazeInDoc = docWithSolutions.pages[0].elements.find((e) => e.id === maze.id) as PuzzleElement;
    sourceMazeInDoc.seed = 9999;

    // 3. Layout solution page again - should reflect new solution path immediately
    const layout2 = layout(docWithSolutions, solPage.id);
    const pathPrimitives2 = layout2.primitives.filter((p) => p.kind === 'path');
    expect(pathPrimitives2.length).toBeGreaterThan(0);
    const path2D = (pathPrimitives2[0] as { d: string }).d;

    expect(path1D).not.toBe(path2D);
  });

  it('Menghapus puzzle sumber membuat solusi tidak valid: layout tidak melempar galat dan menghasilkan penanda kosong', () => {
    const doc = createDocument('letter');
    const ctx = {
      pageWidthMm: 215.9,
      pageHeightMm: 279.4,
      margins: { topMm: 12.7, bottomMm: 12.7, leftMm: 12.7, rightMm: 12.7 },
    };

    const maze = createDefaultMazeElement(ctx);
    doc.pages[0].elements.push(maze);

    const docWithSolutions = applySolutionsSection(doc);
    const solPage = docWithSolutions.pages.find((p) => p.role === 'solutions')!;

    // Remove source puzzle from page 1
    docWithSolutions.pages[0].elements = [];

    // Layout should NOT throw an error
    let layoutResult;
    expect(() => {
      layoutResult = layout(docWithSolutions, solPage.id);
    }).not.toThrow();

    expect(layoutResult).toBeDefined();
    // Should have warning and empty placeholder marker
    expect(layoutResult!.warnings.length).toBeGreaterThan(0);
    const placeholderRect = layoutResult!.primitives.find(
      (p) => p.kind === 'rect' && p.strokeDasharray === '2 2' && p.stroke === '#cbd5e1'
    );
    expect(placeholderRect).toBeDefined();
  });

  it('Menjalankan generateSolutionsSection() / applySolutionsSection() dua kali tidak menggandakan halaman (idempoten)', () => {
    const doc = createDocument('letter');
    const ctx = {
      pageWidthMm: 215.9,
      pageHeightMm: 279.4,
      margins: { topMm: 12.7, bottomMm: 12.7, leftMm: 12.7, rightMm: 12.7 },
    };

    const m1 = createDefaultMazeElement(ctx);
    const m2 = createDefaultSudokuElement(ctx);
    doc.pages[0].elements.push(m1, m2);

    const doc1 = applySolutionsSection(doc);
    const solutionsPages1 = doc1.pages.filter((p) => p.role === 'solutions');
    expect(solutionsPages1.length).toBe(1);

    // Apply a second time
    const doc2 = applySolutionsSection(doc1);
    const solutionsPages2 = doc2.pages.filter((p) => p.role === 'solutions');
    expect(solutionsPages2.length).toBe(1);
    expect(doc2.pages.length).toBe(doc1.pages.length);
  });

  it('Skema Zod menolak mirrorOf yang menunjuk elemen non-puzzle', () => {
    const doc = createDocument('letter');

    // Add a text element to page 1
    const textEl: TextElement = {
      id: 'text-1',
      type: 'text',
      x: 10,
      y: 10,
      w: 100,
      h: 20,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Bukan Puzzle',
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
    doc.pages[0].elements.push(textEl);

    // Add a mirror puzzle pointing to text-1
    const invalidMirrorPuzzle: PuzzleElement = {
      id: 'mirror-invalid',
      type: 'puzzle',
      x: 10,
      y: 40,
      w: 50,
      h: 50,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      showSolution: true,
      mirrorOf: {
        pageId: doc.pages[0].id,
        elementId: textEl.id,
      },
    };
    doc.pages[0].elements.push(invalidMirrorPuzzle);

    // DocumentSchema must reject this!
    const result = DocumentSchema.safeParse(doc);
    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.message.includes('non-puzzle'));
      expect(issue).toBeDefined();
    }
  });
});
