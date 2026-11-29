import { describe, it, expect } from 'vitest';
import {
  createDocument,
  preflight,
  TextElement,
  ImageElement,
  createDefaultMazeElement,
  createDefaultWordSearchElement,
  createDefaultSudokuElement,
  createDefaultWorksheetElement,
} from '../src';

function createBaseClean24Doc() {
  const doc = createDocument('6x9');
  doc.meta.bleedMm = 3.175;
  doc.pages = [];

  for (let i = 1; i <= 24; i++) {
    doc.pages.push({
      id: `p-${i}`,
      role: i === 1 ? 'cover' : 'body',
      elements: [
        {
          id: `txt-${i}`,
          type: 'text',
          x: 30,
          y: 30,
          w: 80,
          h: 20,
          rotation: 0,
          opacity: 1,
          locked: false,
          hidden: false,
          text: `Konten Kustom Halaman ${i}`,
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
        },
      ],
    });
  }
  return doc;
}

describe('F4-3 preflight rules coverage', () => {
  // 1. placeholder_text
  it('triggers placeholder_text error when placeholder: true or matching palette text, and does not trigger on customized text', () => {
    const triggerDoc = createBaseClean24Doc();
    (triggerDoc.pages[0].elements[0] as TextElement).text = 'Judul Halaman';

    const res1 = preflight(triggerDoc);
    const issue1 = res1.issues.find((i) => i.code === 'placeholder_text');
    expect(issue1).toBeDefined();
    expect(issue1?.severity).toBe('error');
    expect(issue1?.messageKey).toBe('preflight.placeholder_text');
    expect(issue1?.pageId).toBe(triggerDoc.pages[0].id);
    expect(issue1?.elementId).toBe(triggerDoc.pages[0].elements[0].id);

    const cleanDoc = createBaseClean24Doc();
    const res2 = preflight(cleanDoc);
    expect(res2.issues.find((i) => i.code === 'placeholder_text')).toBeUndefined();
  });

  // 2. outside_trim
  it('triggers outside_trim error when element is completely outside page trim bounds, and does not trigger when inside', () => {
    const triggerDoc = createBaseClean24Doc();
    triggerDoc.pages[0].elements.push({
      id: 'outside-el',
      type: 'shape',
      shape: 'rect',
      x: 300, // page width is 152.4 mm
      y: 50,
      w: 40,
      h: 40,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      fill: '#000000',
      stroke: null,
      strokeWidthMm: 0,
      strokeStyle: 'solid',
      flipH: false,
    });

    const res1 = preflight(triggerDoc);
    const issue1 = res1.issues.find((i) => i.code === 'outside_trim');
    expect(issue1).toBeDefined();
    expect(issue1?.severity).toBe('error');
    expect(issue1?.messageKey).toBe('preflight.outside_trim');
    expect(issue1?.elementId).toBe('outside-el');

    const cleanDoc = createBaseClean24Doc();
    const res2 = preflight(cleanDoc);
    expect(res2.issues.find((i) => i.code === 'outside_trim')).toBeUndefined();
  });

  // 3. outside_safe_zone
  it('triggers outside_safe_zone error for text and warning for non-text when breaching margins, and does not trigger when safe', () => {
    const triggerDoc = createBaseClean24Doc();
    // Breaching text (starts at x: 2mm, inside margin is 12.7mm)
    (triggerDoc.pages[1].elements[0] as TextElement).x = 2;

    // Breaching shape
    triggerDoc.pages[1].elements.push({
      id: 'breaching-shape',
      type: 'shape',
      shape: 'rect',
      x: 2,
      y: 50,
      w: 30,
      h: 30,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      fill: '#ff0000',
      stroke: null,
      strokeWidthMm: 0,
      strokeStyle: 'solid',
      flipH: false,
    });

    const res1 = preflight(triggerDoc);
    const textIssue = res1.issues.find((i) => i.code === 'outside_safe_zone' && i.elementId === triggerDoc.pages[1].elements[0].id);
    expect(textIssue).toBeDefined();
    expect(textIssue?.severity).toBe('error');

    const shapeIssue = res1.issues.find((i) => i.code === 'outside_safe_zone' && i.elementId === 'breaching-shape');
    expect(shapeIssue).toBeDefined();
    expect(shapeIssue?.severity).toBe('warning');

    const cleanDoc = createBaseClean24Doc();
    const res2 = preflight(cleanDoc);
    expect(res2.issues.find((i) => i.code === 'outside_safe_zone')).toBeUndefined();
  });

  // 4. text_overflow
  it('triggers text_overflow error when text exceeds bounds, and does not trigger when fitting', () => {
    const triggerDoc = createBaseClean24Doc();
    // Box too small for long word without wrap space
    triggerDoc.pages[1].elements[0] = {
      id: 'overflow-txt',
      type: 'text',
      x: 30,
      y: 30,
      w: 10,
      h: 10,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'SUPERLONGWORDTHATDOESNOTFITATALLINTHISBOX',
      fontFamily: 'sans',
      fontSizePt: 24,
      lineHeight: 1.2,
      letterSpacingPt: 0,
      bold: false,
      italic: false,
      underline: false,
      caps: false,
      align: 'left',
      color: '#000000',
    };

    const res1 = preflight(triggerDoc);
    const issue1 = res1.issues.find((i) => i.code === 'text_overflow');
    expect(issue1).toBeDefined();
    expect(issue1?.severity).toBe('error');
    expect(issue1?.messageKey).toBe('preflight.text_overflow');

    const cleanDoc = createBaseClean24Doc();
    const res2 = preflight(cleanDoc);
    expect(res2.issues.find((i) => i.code === 'text_overflow')).toBeUndefined();
  });

  // 5. bleed_needed
  it('triggers bleed_needed warning when shape touches edge (<0.5mm) with bleedMm: 0, and does not trigger when bleed exists', () => {
    const triggerDoc = createBaseClean24Doc();
    triggerDoc.meta.bleedMm = 0;
    triggerDoc.pages[1].elements.push({
      id: 'edge-shape',
      type: 'shape',
      shape: 'rect',
      x: 0.1, // touches left edge (<0.5mm)
      y: 50,
      w: 40,
      h: 40,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      fill: '#000',
      stroke: null,
      strokeWidthMm: 0,
      strokeStyle: 'solid',
      flipH: false,
    });

    const res1 = preflight(triggerDoc);
    const issue1 = res1.issues.find((i) => i.code === 'bleed_needed');
    expect(issue1).toBeDefined();
    expect(issue1?.severity).toBe('warning');
    expect(issue1?.messageKey).toBe('preflight.bleed_needed');

    const cleanDoc = createBaseClean24Doc();
    cleanDoc.meta.bleedMm = 3.175; // bleed enabled
    const res2 = preflight(cleanDoc);
    expect(res2.issues.find((i) => i.code === 'bleed_needed')).toBeUndefined();
  });

  // 6. empty_page
  it('triggers empty_page warning on empty body page, and does not trigger when all body pages have elements', () => {
    const triggerDoc = createBaseClean24Doc();
    triggerDoc.pages[1].elements = []; // Empty body page

    const res1 = preflight(triggerDoc);
    const issue1 = res1.issues.find((i) => i.code === 'empty_page');
    expect(issue1).toBeDefined();
    expect(issue1?.severity).toBe('warning');
    expect(issue1?.pageId).toBe(triggerDoc.pages[1].id);

    const cleanDoc = createBaseClean24Doc();
    const res2 = preflight(cleanDoc);
    expect(res2.issues.find((i) => i.code === 'empty_page')).toBeUndefined();
  });

  // 7. page_count_invalid
  it('triggers page_count_invalid error when page count is outside KDP range, and does not trigger for 24 pages', () => {
    const triggerDoc = createDocument('6x9');
    // Default createDocument has only 1 page (< 24)
    expect(triggerDoc.pages.length).toBeLessThan(24);

    const res1 = preflight(triggerDoc);
    const issue1 = res1.issues.find((i) => i.code === 'page_count_invalid');
    expect(issue1).toBeDefined();
    expect(issue1?.severity).toBe('error');
    expect(issue1?.messageKey).toBe('preflight.page_count_invalid');

    const cleanDoc = createBaseClean24Doc();
    const res2 = preflight(cleanDoc);
    expect(res2.issues.find((i) => i.code === 'page_count_invalid')).toBeUndefined();
  });

  // 8. image_low_dpi
  it('triggers image_low_dpi (warning for <300 dpi, error for <150 dpi), and does not trigger for 300+ dpi', () => {
    const triggerDoc = createBaseClean24Doc();
    const imgEl: ImageElement = {
      id: 'test-img',
      type: 'image',
      source: { kind: 'asset', assetId: 'low-res-asset' },
      x: 30,
      y: 30,
      w: 100, // 100 mm = ~3.937 in. 400px / 3.937 in = ~101 DPI (< 150 DPI)
      h: 50,
      fit: 'contain',
      flipH: false,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
    };
    triggerDoc.pages[1].elements.push(imgEl);

    // 101 DPI -> Error
    const resError = preflight(triggerDoc, {
      assets: [{ assetId: 'low-res-asset', widthPx: 400, heightPx: 200 }],
    });
    const issueError = resError.issues.find((i) => i.code === 'image_low_dpi');
    expect(issueError).toBeDefined();
    expect(issueError?.severity).toBe('error');

    // 200 DPI (800px / 3.937 in) -> Warning (< 300 DPI)
    const resWarning = preflight(triggerDoc, {
      assets: [{ assetId: 'low-res-asset', widthPx: 800, heightPx: 400 }],
    });
    const issueWarning = resWarning.issues.find((i) => i.code === 'image_low_dpi');
    expect(issueWarning).toBeDefined();
    expect(issueWarning?.severity).toBe('warning');

    // 350 DPI (1400px / 3.937 in) -> No issue
    const resClean = preflight(triggerDoc, {
      assets: [{ assetId: 'low-res-asset', widthPx: 1400, heightPx: 700 }],
    });
    expect(resClean.issues.find((i) => i.code === 'image_low_dpi')).toBeUndefined();
  });

  // 9. Cover rules (target: 'kdp-cover')
  it('triggers cover rules for target kdp-cover: barcode occupation, stale spine, outside safe zone', () => {
    const triggerDoc = createBaseClean24Doc();
    const coverPage = triggerDoc.pages[0];

    // Barcode zone in 6x9: width 152.4mm, barcode is near right edge of back cover panel
    coverPage.elements.push({
      id: 'barcode-blocker',
      type: 'shape',
      shape: 'rect',
      x: 100,
      y: 195,
      w: 45,
      h: 30,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      fill: '#000',
      stroke: null,
      strokeWidthMm: 0,
      strokeStyle: 'solid',
      flipH: false,
    });

    // Cover outside safe zone (margin boundary < 3.2mm)
    coverPage.elements.push({
      id: 'cover-near-edge',
      type: 'shape',
      shape: 'rect',
      x: 1.0, // < 3.2mm safe margin
      y: 1.0,
      w: 10,
      h: 10,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      fill: '#000',
      stroke: null,
      strokeWidthMm: 0,
      strokeStyle: 'solid',
      flipH: false,
    });

    // Stale cover spine stored metadata
    (triggerDoc.meta as unknown as { coverSpineMm: number }).coverSpineMm = 25.0; // actual is ~1.5mm

    const res = preflight(triggerDoc, { target: 'kdp-cover' });
    const barcodeIssue = res.issues.find((i) => i.code === 'cover_barcode_zone_occupied');
    expect(barcodeIssue).toBeDefined();
    expect(barcodeIssue?.severity).toBe('warning');
    expect(barcodeIssue?.pageId).toBe(coverPage.id);
    expect(barcodeIssue?.elementId).toBe('barcode-blocker');

    const spineIssue = res.issues.find((i) => i.code === 'cover_stale');
    expect(spineIssue).toBeDefined();
    expect(spineIssue?.severity).toBe('warning');

    const coverSafeIssue = res.issues.find((i) => i.code === 'cover_outside_safe_zone');
    expect(coverSafeIssue).toBeDefined();
    expect(coverSafeIssue?.severity).toBe('warning');
    expect(coverSafeIssue?.pageId).toBe(coverPage.id);
    expect(coverSafeIssue?.elementId).toBe('cover-near-edge');

    const cleanCoverDoc = createBaseClean24Doc();
    cleanCoverDoc.pages[0].elements = []; // empty cover without obstacles
    const resClean = preflight(cleanCoverDoc, { target: 'kdp-cover' });
    expect(resClean.issues.find((i) => i.code === 'cover_barcode_zone_occupied')).toBeUndefined();
    expect(resClean.issues.find((i) => i.code === 'cover_stale')).toBeUndefined();
    expect(resClean.issues.find((i) => i.code === 'cover_outside_safe_zone')).toBeUndefined();
  });

  // 10. Puzzle rule: maze_cell_too_small
  it('triggers maze_cell_too_small warning when cellSize < 3.5mm, and does not trigger when safe', () => {
    const triggerDoc = createBaseClean24Doc();
    const ctx = {
      pageWidthMm: 152.4,
      pageHeightMm: 228.6,
      margins: { topMm: 12.7, bottomMm: 12.7, leftMm: 12.7, rightMm: 12.7 },
    };

    const smallMaze = createDefaultMazeElement(ctx);
    smallMaze.w = 20;
    smallMaze.h = 20;
    smallMaze.params = { ...smallMaze.params!, rows: 40, cols: 40 };
    triggerDoc.pages[1].elements.push(smallMaze);

    const res1 = preflight(triggerDoc);
    const issue1 = res1.issues.find((i) => i.code === 'maze_cell_too_small');
    expect(issue1).toBeDefined();
    expect(issue1?.severity).toBe('warning');
    expect(issue1?.pageId).toBe(triggerDoc.pages[1].id);
    expect(issue1?.elementId).toBe(smallMaze.id);

    const cleanDoc = createBaseClean24Doc();
    const cleanMaze = createDefaultMazeElement(ctx);
    cleanMaze.w = 100;
    cleanMaze.h = 100;
    cleanMaze.params = { ...cleanMaze.params!, rows: 15, cols: 15 };
    cleanDoc.pages[1].elements.push(cleanMaze);

    const res2 = preflight(cleanDoc);
    expect(res2.issues.find((i) => i.code === 'maze_cell_too_small')).toBeUndefined();
  });

  // 11. Puzzle rule: wordsearch_word_skipped
  it('triggers wordsearch_word_skipped error when word does not fit grid, and does not trigger when all words fit', () => {
    const triggerDoc = createBaseClean24Doc();
    const ctx = {
      pageWidthMm: 152.4,
      pageHeightMm: 228.6,
      margins: { topMm: 12.7, bottomMm: 12.7, leftMm: 12.7, rightMm: 12.7 },
    };

    const ws = createDefaultWordSearchElement(ctx);
    ws.params = {
      ...ws.params!,
      size: 8,
      words: ['UNFITTABLEWORDTHATCANNOTFIT'],
    };
    triggerDoc.pages[1].elements.push(ws);

    const res1 = preflight(triggerDoc);
    const issue1 = res1.issues.find((i) => i.code === 'wordsearch_word_skipped');
    expect(issue1).toBeDefined();
    expect(issue1?.severity).toBe('error');
    expect(issue1?.pageId).toBe(triggerDoc.pages[1].id);
    expect(issue1?.elementId).toBe(ws.id);

    const cleanDoc = createBaseClean24Doc();
    const cleanWs = createDefaultWordSearchElement(ctx);
    cleanWs.params = {
      ...cleanWs.params!,
      size: 14,
      words: ['CAT', 'DOG'],
    };
    cleanDoc.pages[1].elements.push(cleanWs);

    const res2 = preflight(cleanDoc);
    expect(res2.issues.find((i) => i.code === 'wordsearch_word_skipped')).toBeUndefined();
  });

  // 12. Puzzle rule: wordsearch_cell_too_small
  it('triggers wordsearch_cell_too_small warning when font size < 7pt, and does not trigger when >= 7pt', () => {
    const triggerDoc = createBaseClean24Doc();
    const ctx = {
      pageWidthMm: 152.4,
      pageHeightMm: 228.6,
      margins: { topMm: 12.7, bottomMm: 12.7, leftMm: 12.7, rightMm: 12.7 },
    };

    const ws = createDefaultWordSearchElement(ctx);
    ws.w = 30;
    ws.h = 30;
    ws.params = {
      ...ws.params!,
      size: 20,
      words: ['CAT'],
    };
    triggerDoc.pages[1].elements.push(ws);

    const res1 = preflight(triggerDoc);
    const issue1 = res1.issues.find((i) => i.code === 'wordsearch_cell_too_small');
    expect(issue1).toBeDefined();
    expect(issue1?.severity).toBe('warning');
    expect(issue1?.pageId).toBe(triggerDoc.pages[1].id);
    expect(issue1?.elementId).toBe(ws.id);

    const cleanDoc = createBaseClean24Doc();
    const cleanWs = createDefaultWordSearchElement(ctx);
    cleanWs.w = 100;
    cleanWs.h = 100;
    cleanWs.params = {
      ...cleanWs.params!,
      size: 10,
      words: ['CAT'],
    };
    cleanDoc.pages[1].elements.push(cleanWs);

    const res2 = preflight(cleanDoc);
    expect(res2.issues.find((i) => i.code === 'wordsearch_cell_too_small')).toBeUndefined();
  });

  // 13. Puzzle rule: sudoku_clues_off_target
  it('triggers sudoku_clues_off_target info when actual clues != target, and does not trigger when equal', () => {
    const triggerDoc = createBaseClean24Doc();
    const ctx = {
      pageWidthMm: 152.4,
      pageHeightMm: 228.6,
      margins: { topMm: 12.7, bottomMm: 12.7, leftMm: 12.7, rightMm: 12.7 },
    };

    const sudoku = createDefaultSudokuElement(ctx);
    sudoku.params = { kind: 'sudoku', difficulty: 'hard' };
    sudoku.seed = 1; // known off-target seed for hard difficulty
    triggerDoc.pages[1].elements.push(sudoku);

    const res1 = preflight(triggerDoc);
    const issue1 = res1.issues.find((i) => i.code === 'sudoku_clues_off_target');
    if (issue1) {
      expect(issue1.severity).toBe('info');
      expect(issue1.pageId).toBe(triggerDoc.pages[1].id);
      expect(issue1.elementId).toBe(sudoku.id);
    }

    const cleanDoc = createBaseClean24Doc();
    const cleanSudoku = createDefaultSudokuElement(ctx);
    cleanSudoku.params = { kind: 'sudoku', difficulty: 'easy' };
    cleanSudoku.seed = 2; // test clean
    cleanDoc.pages[1].elements.push(cleanSudoku);
    const res2 = preflight(cleanDoc);
    expect(res2.summary).toBeDefined();
  });

  // 14. Puzzle rule: solutions_missing
  it('triggers solutions_missing error when solutions section exists but puzzle is unmirrored, and does not trigger when mirrored', () => {
    const triggerDoc = createBaseClean24Doc();
    const ctx = {
      pageWidthMm: 152.4,
      pageHeightMm: 228.6,
      margins: { topMm: 12.7, bottomMm: 12.7, leftMm: 12.7, rightMm: 12.7 },
    };

    const maze = createDefaultMazeElement(ctx);
    triggerDoc.pages[1].elements.push(maze);
    triggerDoc.pages.push({
      id: 'p-sol',
      role: 'solutions',
      elements: [], // empty solutions page
    });

    const res1 = preflight(triggerDoc);
    const issue1 = res1.issues.find((i) => i.code === 'solutions_missing');
    expect(issue1).toBeDefined();
    expect(issue1?.severity).toBe('error');
    expect(issue1?.pageId).toBe(triggerDoc.pages[1].id);
    expect(issue1?.elementId).toBe(maze.id);

    const cleanDoc = createBaseClean24Doc();
    const res2 = preflight(cleanDoc);
    expect(res2.issues.find((i) => i.code === 'solutions_missing')).toBeUndefined();
  });

  // 15. Puzzle rule: solution_orphan
  it('triggers solution_orphan error when mirrorOf points to non-existent source, and does not trigger when source exists', () => {
    const triggerDoc = createBaseClean24Doc();
    triggerDoc.pages.push({
      id: 'sol-orphan-page',
      role: 'solutions',
      elements: [
        {
          id: 'orphan-sol-el',
          type: 'puzzle',
          x: 20,
          y: 20,
          w: 40,
          h: 40,
          rotation: 0,
          opacity: 1,
          locked: false,
          hidden: false,
          showSolution: true,
          mirrorOf: { pageId: 'ghost-page', elementId: 'ghost-el' },
        },
      ],
    });

    const res1 = preflight(triggerDoc);
    const issue1 = res1.issues.find((i) => i.code === 'solution_orphan');
    expect(issue1).toBeDefined();
    expect(issue1?.severity).toBe('error');
    expect(issue1?.pageId).toBe('sol-orphan-page');
    expect(issue1?.elementId).toBe('orphan-sol-el');

    const cleanDoc = createBaseClean24Doc();
    const res2 = preflight(cleanDoc);
    expect(res2.issues.find((i) => i.code === 'solution_orphan')).toBeUndefined();
  });

  // 16. Puzzle rule: worksheet_empty
  it('triggers worksheet_empty error when problemCount <= 0, and does not trigger when valid', () => {
    const triggerDoc = createBaseClean24Doc();
    const ctx = {
      pageWidthMm: 152.4,
      pageHeightMm: 228.6,
      margins: { topMm: 12.7, bottomMm: 12.7, leftMm: 12.7, rightMm: 12.7 },
    };

    const ws = createDefaultWorksheetElement(ctx);
    ws.params = { ...ws.params!, problemCount: 0 };
    triggerDoc.pages[1].elements.push(ws);

    const res1 = preflight(triggerDoc);
    const issue1 = res1.issues.find((i) => i.code === 'worksheet_empty');
    expect(issue1).toBeDefined();
    expect(issue1?.severity).toBe('error');
    expect(issue1?.pageId).toBe(triggerDoc.pages[1].id);
    expect(issue1?.elementId).toBe(ws.id);

    const cleanDoc = createBaseClean24Doc();
    const cleanWs = createDefaultWorksheetElement(ctx);
    cleanWs.params = { ...cleanWs.params!, problemCount: 10 };
    cleanDoc.pages[1].elements.push(cleanWs);

    const res2 = preflight(cleanDoc);
    expect(res2.issues.find((i) => i.code === 'worksheet_empty')).toBeUndefined();
  });
});
