import { describe, it, expect } from 'vitest';
import {
  createDocument,
  createDefaultMazeElement,
  createDefaultSudokuElement,
  createDefaultWordSearchElement,
  createDefaultWorksheetElement,
  applySolutionsSection,
  runPuzzlePreflight,
  checkMazeCellTooSmall,
  checkWordSearchWordSkipped,
  checkWordSearchCellTooSmall,
  checkSudokuCluesOffTarget,
  checkSolutionsMissing,
  checkSolutionOrphan,
  checkWorksheetEmpty,
  MIN_CELL_MM,
  MIN_LETTER_PT,
  PuzzleElement,
} from '../src';

const ctx = {
  pageWidthMm: 215.9,
  pageHeightMm: 279.4,
  margins: { topMm: 12.7, bottomMm: 12.7, leftMm: 12.7, rightMm: 12.7 },
};

function createCleanDocument() {
  const doc = createDocument('letter');
  // Add a standard valid maze and sudoku
  const maze = createDefaultMazeElement(ctx);
  maze.w = 120;
  maze.h = 120;
  maze.params = {
    ...maze.params!,
    rows: 15,
    cols: 15,
  };
  doc.pages[0].elements.push(maze);
  return doc;
}

describe('F2-11 Aturan Preflight untuk Puzzle', () => {
  it('print-constants: MIN_CELL_MM dan MIN_LETTER_PT didefinisikan dengan benar', () => {
    expect(MIN_CELL_MM).toBe(3.5);
    expect(MIN_LETTER_PT).toBe(7.0);
  });

  it('Dokumen bersih (fixture) menghasilkan daftar masalah kosong', () => {
    const cleanDoc = createCleanDocument();
    const issues = runPuzzlePreflight(cleanDoc);
    expect(issues).toEqual([]);
  });

  it('1. maze_cell_too_small: terpicu saat cellSize < MIN_CELL_MM, tidak terpicu saat cellSize >= MIN_CELL_MM', () => {
    // A. Trigger fixture: 60 rows in 50mm height -> cell < 1mm
    const triggerDoc = createDocument('letter');
    const smallMaze = createDefaultMazeElement(ctx);
    smallMaze.w = 50;
    smallMaze.h = 50;
    smallMaze.params = { ...smallMaze.params!, rows: 50, cols: 50 };
    triggerDoc.pages[0].elements.push(smallMaze);

    const issues = checkMazeCellTooSmall(triggerDoc);
    expect(issues.length).toBe(1);
    expect(issues[0].code).toBe('maze_cell_too_small');
    expect(issues[0].level).toBe('warning');
    expect(issues[0].pageId).toBe(triggerDoc.pages[0].id);
    expect(issues[0].elementId).toBe(smallMaze.id);

    // B. Clean fixture: cellSize = 120/15 = 8mm >= 3.5mm
    const cleanDoc = createCleanDocument();
    const cleanIssues = checkMazeCellTooSmall(cleanDoc);
    expect(cleanIssues).toEqual([]);
  });

  it('2. wordsearch_word_skipped: terpicu saat ada kata yang tidak muat, tidak terpicu saat semua kata muat', () => {
    // A. Trigger fixture: word "SUPERLONGWORDTHATCANNOTFIT" in size 8
    const triggerDoc = createDocument('letter');
    const ws = createDefaultWordSearchElement(ctx);
    ws.params = {
      ...ws.params!,
      size: 8,
      words: ['SUPERLONGWORDTHATCANNOTFIT'],
    };
    triggerDoc.pages[0].elements.push(ws);

    const issues = checkWordSearchWordSkipped(triggerDoc);
    expect(issues.length).toBe(1);
    expect(issues[0].code).toBe('wordsearch_word_skipped');
    expect(issues[0].level).toBe('error');
    expect(issues[0].pageId).toBe(triggerDoc.pages[0].id);
    expect(issues[0].elementId).toBe(ws.id);

    // B. Clean fixture: standard words in size 12
    const cleanDoc = createDocument('letter');
    const cleanWs = createDefaultWordSearchElement(ctx);
    cleanWs.params = {
      ...cleanWs.params!,
      size: 14,
      words: ['CAT', 'DOG'],
    };
    cleanDoc.pages[0].elements.push(cleanWs);
    const cleanIssues = checkWordSearchWordSkipped(cleanDoc);
    expect(cleanIssues).toEqual([]);
  });

  it('3. wordsearch_cell_too_small: terpicu saat fontSizePt < MIN_LETTER_PT, tidak terpicu saat >= MIN_LETTER_PT', () => {
    // A. Trigger fixture: size 20 in 40mm element -> cellSize = 2mm -> font = 5pt < 7pt
    const triggerDoc = createDocument('letter');
    const tinyWs = createDefaultWordSearchElement(ctx);
    tinyWs.w = 40;
    tinyWs.h = 40;
    tinyWs.params = {
      ...tinyWs.params!,
      size: 20,
      words: ['CAT'],
    };
    triggerDoc.pages[0].elements.push(tinyWs);

    const issues = checkWordSearchCellTooSmall(triggerDoc);
    expect(issues.length).toBe(1);
    expect(issues[0].code).toBe('wordsearch_cell_too_small');
    expect(issues[0].level).toBe('warning');
    expect(issues[0].pageId).toBe(triggerDoc.pages[0].id);
    expect(issues[0].elementId).toBe(tinyWs.id);

    // B. Clean fixture: size 10 in 100mm -> cellSize = 10mm -> font = 14pt >= 7pt
    const cleanDoc = createDocument('letter');
    const normalWs = createDefaultWordSearchElement(ctx);
    normalWs.w = 100;
    normalWs.h = 100;
    normalWs.params = {
      ...normalWs.params!,
      size: 10,
      words: ['CAT'],
    };
    cleanDoc.pages[0].elements.push(normalWs);
    const cleanIssues = checkWordSearchCellTooSmall(cleanDoc);
    expect(cleanIssues).toEqual([]);
  });

  it('4. sudoku_clues_off_target: terpicu saat actualClues berbeda dari target difficulty, tidak terpicu saat sama', () => {
    const doc = createDocument('letter');
    const sudoku = createDefaultSudokuElement(ctx);
    doc.pages[0].elements.push(sudoku);

    // Trigger fixture: 'hard' difficulty target 24. Find seed that gives != 24.
    sudoku.params = { kind: 'sudoku', difficulty: 'hard' };
    let offTargetSeed = -1;
    for (let s = 1; s < 500; s++) {
      sudoku.seed = s;
      const issues = checkSudokuCluesOffTarget(doc);
      if (issues.length > 0) {
        offTargetSeed = s;
        break;
      }
    }
    expect(offTargetSeed).not.toBe(-1);
    
    sudoku.seed = offTargetSeed;
    const triggerIssues = checkSudokuCluesOffTarget(doc);
    expect(triggerIssues.length).toBe(1);
    expect(triggerIssues[0].code).toBe('sudoku_clues_off_target');

    // Clean fixture: 'easy' difficulty target 36
    sudoku.params = { kind: 'sudoku', difficulty: 'easy' };
    // Find a seed that hits exactly 36
    let onTargetSeed = -1;
    for (let s = 1; s < 500; s++) {
      sudoku.seed = s;
      const issues = checkSudokuCluesOffTarget(doc);
      if (issues.length === 0) {
        onTargetSeed = s;
        break;
      }
    }
    expect(onTargetSeed).not.toBe(-1);
    sudoku.seed = onTargetSeed;
    const cleanIssues = checkSudokuCluesOffTarget(doc);
    expect(cleanIssues.length).toBe(0);
  });

  it('5. solutions_missing: terpicu jika ada bagian solusi tapi puzzle tidak tercover, tidak terpicu saat semua tercover', () => {
    const doc = createDocument('letter');
    const m1 = createDefaultMazeElement(ctx);
    doc.pages[0].elements.push(m1);

    // Generate solutions for m1
    const docWithSol = applySolutionsSection(doc);
    expect(checkSolutionsMissing(docWithSol)).toEqual([]);

    // Now add a second puzzle (m2) to page 1 without updating solutions section
    const m2 = createDefaultSudokuElement(ctx);
    docWithSol.pages[0].elements.push(m2);

    const issues = checkSolutionsMissing(docWithSol);
    expect(issues.length).toBe(1);
    expect(issues[0].code).toBe('solutions_missing');
    expect(issues[0].level).toBe('error');
    expect(issues[0].elementId).toBe(m2.id);
  });

  it('6. solution_orphan: terpicu saat mirrorOf menunjuk sumber yang hilang, tidak terpicu saat sumber ada', () => {
    const doc = createDocument('letter');
    const m1 = createDefaultMazeElement(ctx);
    doc.pages[0].elements.push(m1);

    const docWithSol = applySolutionsSection(doc);
    expect(checkSolutionOrphan(docWithSol)).toEqual([]);

    // Remove source m1
    docWithSol.pages[0].elements = [];

    const issues = checkSolutionOrphan(docWithSol);
    expect(issues.length).toBe(1);
    expect(issues[0].code).toBe('solution_orphan');
    expect(issues[0].level).toBe('error');
    expect(issues[0].pageId).toBe(docWithSol.pages[1].id);
  });

  it('7. worksheet_empty: terpicu jika worksheet tidak memiliki soal, tidak terpicu saat memiliki soal', () => {
    const doc = createDocument('letter');
    const ws = createDefaultWorksheetElement(ctx);
    ws.params = {
      ...ws.params!,
      problemCount: 0 as unknown as number,
    };
    doc.pages[0].elements.push(ws);

    const issues = checkWorksheetEmpty(doc);
    expect(issues.length).toBe(1);
    expect(issues[0].code).toBe('worksheet_empty');
    expect(issues[0].level).toBe('error');
    expect(issues[0].elementId).toBe(ws.id);

    // Clean fixture
    ws.params.problemCount = 10;
    const cleanIssues = checkWorksheetEmpty(doc);
    expect(cleanIssues).toEqual([]);
  });

  it('Pesan tidak memuat istilah teknis mentah (tidak ada undefined, NaN, atau nama bidang kode)', () => {
    // Generate all kinds of issues to test their messages
    const triggerDoc = createDocument('letter');
    const m = createDefaultMazeElement(ctx);
    m.w = 10;
    m.h = 10;
    m.params = { ...m.params!, rows: 40, cols: 40 };

    const ws = createDefaultWordSearchElement(ctx);
    ws.w = 30;
    ws.h = 30;
    ws.params = { ...ws.params!, size: 18, words: ['IMPOSSIBLYLONGWORD'] };

    const emptyWs = createDefaultWorksheetElement(ctx);
    emptyWs.params = { ...emptyWs.params!, problemCount: 0 };

    const orphanPuzzle: PuzzleElement = {
      id: 'orphan-1',
      type: 'puzzle',
      x: 10,
      y: 10,
      w: 40,
      h: 40,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      showSolution: true,
      mirrorOf: { pageId: 'missing-page', elementId: 'missing-el' },
    };

    triggerDoc.pages[0].elements.push(m, ws, emptyWs, orphanPuzzle);

    // Add solutions section to trigger solutions_missing
    triggerDoc.pages.push({
      id: 'sol-page',
      role: 'solutions',
      elements: [orphanPuzzle],
    });

    const issues = runPuzzlePreflight(triggerDoc);
    expect(issues.length).toBeGreaterThan(0);

    const forbiddenWords = ['undefined', 'NaN', 'null', 'wordsearchParams', 'mazeParams', 'problemCount', 'actualClues'];

    for (const issue of issues) {
      expect(issue.pageId).toBeTruthy();
      expect(issue.elementId).toBeTruthy();
      expect(issue.message).toBeTruthy();
      expect(issue.hint).toBeTruthy();

      for (const word of forbiddenWords) {
        expect(issue.message.toLowerCase()).not.toContain(word.toLowerCase());
        expect(issue.hint.toLowerCase()).not.toContain(word.toLowerCase());
      }
    }
  });
});
