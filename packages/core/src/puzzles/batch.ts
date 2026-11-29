import { Page, PuzzleParams, PageRole, PuzzleElement, DocumentMeta } from '../schema';
import { deriveSeed } from './rng';
import { difficultyPreset } from '../registry/puzzles';
import { DEFAULT_WORDSEARCH_THEMES } from './wordsearch';

export type BatchKind = 'maze' | 'wordsearch' | 'sudoku' | 'worksheet' | 'mixed';
export type BatchCurve = 'progressive' | 'easy' | 'medium' | 'hard';

export interface BatchOptions {
  kind: BatchKind;
  count: number;
  curve: BatchCurve;
  baseSeed: number;
  wordTheme?: string;
  titles?: string;
  insertAt?: 'after' | 'end';
}

/**
 * Plans a batch of puzzle pages.
 * Returns a list of page objects to be added to the document.
 */
export function planBatch(options: BatchOptions, meta: DocumentMeta): Page[] {
  if (options.count < 1 || options.count > 200) {
    throw new Error('Count must be between 1 and 200');
  }

  const pages: Page[] = [];
  const cycleKinds: BatchKind[] = ['maze', 'wordsearch', 'sudoku'];
  
  // Safe margins and size calculation
  const metaMargins = meta.margins;
  const availW = meta.trim.widthMm - metaMargins.insideMm - metaMargins.outsideMm;
  const availH = meta.trim.heightMm - metaMargins.topMm - metaMargins.bottomMm;
  
  // Adjust for title if present
  const titleSpace = options.titles ? 15 : 0;
  const contentY = metaMargins.topMm + titleSpace;
  const contentH = availH - titleSpace;

  for (let i = 1; i <= options.count; i++) {
    // Deterministic seed for each page
    const seed = deriveSeed(options.baseSeed, String(i));
    
    let level: 'easy' | 'medium' | 'hard' = 'easy';
    if (options.curve === 'progressive') {
      const progress = i / options.count;
      if (progress <= 0.35) level = 'easy';
      else if (progress <= 0.75) level = 'medium';
      else level = 'hard';
    } else {
      level = options.curve as 'easy' | 'medium' | 'hard';
    }

    let currentKind = options.kind;
    if (currentKind === 'mixed') {
      currentKind = cycleKinds[(i - 1) % cycleKinds.length];
    }

    // Get preset params and merge with defaults
    const preset = difficultyPreset(currentKind, level);
    let params: PuzzleParams;

    if (currentKind === 'maze') {
      params = {
        kind: 'maze',
        rows: preset.rows ?? 20,
        cols: preset.cols ?? 20,
        algorithm: 'recursive-backtracker',
        wallThicknessMm: 0.5,
        wallColor: '#000000',
        solutionColor: '#2563eb',
      };
    } else if (currentKind === 'wordsearch') {
      const theme = DEFAULT_WORDSEARCH_THEMES.find(t => t.name === options.wordTheme) || DEFAULT_WORDSEARCH_THEMES[0];
      const size = preset.size ?? 12;
      params = {
        kind: 'wordsearch',
        size,
        words: theme.words.slice(0, Math.floor(size * 1.2)),
        allowDiagonal: true,
        allowReverse: false,
      };
    } else if (currentKind === 'sudoku') {
      params = {
        kind: 'sudoku',
        difficulty: (preset.difficulty as 'easy' | 'medium' | 'hard') || 'medium',
      };
    } else if (currentKind === 'worksheet') {
      params = {
        kind: 'worksheet',
        subject: 'math',
        topic: 'addition',
        grade: (preset.grade || 2) as 1 | 2 | 3 | 4 | 5 | 6,
        problemCount: preset.problemCount || 10,
      };
    } else {
      throw new Error(`Unsupported batch kind: ${currentKind}`);
    }

    const puzzleElement: PuzzleElement = {
      id: `el-${options.baseSeed}-${i}-puzzle`,
      type: 'puzzle',
      x: metaMargins.insideMm,
      y: contentY,
      w: availW,
      h: contentH,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      params,
      seed,
      showSolution: false,
    };

    const page: Page = {
      id: `page-${options.baseSeed}-${i}`,
      role: 'body' as PageRole,
      elements: [puzzleElement],
    };

    if (options.titles) {
      page.elements.push({
        id: `el-${options.baseSeed}-${i}-title`,
        type: 'text',
        text: `${options.titles} ${i}`,
        x: metaMargins.insideMm,
        y: metaMargins.topMm,
        w: availW,
        h: 10,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        fontFamily: 'sans',
        fontSizePt: 14,
        lineHeight: 1.2,
        letterSpacingPt: 0,
        bold: true,
        italic: false,
        underline: false,
        caps: false,
        align: 'center',
        color: '#000000',
      });
    }

    pages.push(page);
  }

  return pages;
}
