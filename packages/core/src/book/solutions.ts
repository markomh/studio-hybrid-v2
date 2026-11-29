import { Document, Page, PuzzleElement, TextElement } from '../schema';
import { newId } from '../ids';
import { computeMargins } from './margins';
import { computeDocumentPagination } from './pagination';
import { getElementDefinition } from '../registry';

export interface SourcePuzzleInfo {
  pageId: string;
  pageIndex: number;
  elementId: string;
  kind: string;
  sourceElement: PuzzleElement;
}

/**
 * Finds all puzzles in the document that have solutionKey enabled.
 * Only searches non-solution pages.
 */
export function collectPuzzlesForSolutions(doc: Document): SourcePuzzleInfo[] {
  const result: SourcePuzzleInfo[] = [];

  doc.pages.forEach((page, pageIndex) => {
    if (page.role === 'solutions') return;

    for (const el of page.elements) {
      if (el.type === 'puzzle') {
        const def = getElementDefinition(el);
        if (def?.capabilities.solutionKey) {
          const puzzle = el as PuzzleElement;
          const kind = puzzle.params?.kind || (puzzle.kind as unknown as { kind: string })?.kind || 'puzzle';
          result.push({
            pageId: page.id,
            pageIndex,
            elementId: puzzle.id,
            kind,
            sourceElement: puzzle,
          });
        }
      }
    }
  });

  return result;
}

/**
 * Generates solution pages (2x2 grid, max 4 puzzles per page) for all qualifying puzzles.
 */
export function generateSolutionsPages(doc: Document): Page[] {
  const puzzles = collectPuzzlesForSolutions(doc);
  if (puzzles.length === 0) return [];

  const pagination = computeDocumentPagination(doc);
  const paginationMap = new Map<string, string | null>();
  pagination.forEach((info) => paginationMap.set(info.pageId, info.displayNumber));

  const widthMm = doc.meta.trim.widthMm;
  const heightMm = doc.meta.trim.heightMm;

  const totalPages = Math.ceil(puzzles.length / 4);
  const solutionPages: Page[] = [];

  for (let pageNum = 0; pageNum < totalPages; pageNum++) {
    const pageId = newId();
    const pageIndex = doc.pages.length + pageNum;
    const margins = computeMargins(doc, pageIndex);

    const availW = widthMm - margins.leftMm - margins.rightMm;
    const availH = heightMm - margins.topMm - margins.bottomMm;

    const headerHeight = 16; // 16mm for title
    const gapX = 8;
    const gapY = 8;
    const labelHeight = 6;

    const cellW = (availW - gapX) / 2;
    const cellH = (availH - headerHeight - gapY) / 2;

    const elements: (PuzzleElement | TextElement)[] = [];

    // Header title
    const headerTitle: TextElement = {
      id: newId(),
      type: 'text',
      x: margins.leftMm,
      y: margins.topMm,
      w: availW,
      h: headerHeight - 4,
      rotation: 0,
      opacity: 1,
      locked: true,
      hidden: false,
      text: totalPages > 1 ? `Kunci Jawaban (Bagian ${pageNum + 1})` : 'Kunci Jawaban',
      fontFamily: 'sans',
      fontSizePt: 16,
      lineHeight: 1.2,
      letterSpacingPt: 0,
      bold: true,
      italic: false,
      underline: false,
      caps: false,
      align: 'center',
      color: '#000000',
    };
    elements.push(headerTitle);

    // Up to 4 puzzles per page in 2x2 grid
    const pagePuzzles = puzzles.slice(pageNum * 4, pageNum * 4 + 4);
    pagePuzzles.forEach((puzzleInfo, gridIdx) => {
      const col = gridIdx % 2;
      const row = Math.floor(gridIdx / 2);

      const cellX = margins.leftMm + col * (cellW + gapX);
      const cellY = margins.topMm + headerHeight + row * (cellH + gapY);

      const pageDisplayNum = paginationMap.get(puzzleInfo.pageId) || String(puzzleInfo.pageIndex + 1);

      // Label text
      const puzzleLabel: TextElement = {
        id: newId(),
        type: 'text',
        x: cellX,
        y: cellY,
        w: cellW,
        h: labelHeight,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        text: `Halaman ${pageDisplayNum}`,
        fontFamily: 'sans',
        fontSizePt: 9,
        lineHeight: 1.2,
        letterSpacingPt: 0,
        bold: true,
        italic: false,
        underline: false,
        caps: false,
        align: 'center',
        color: '#475569',
      };
      elements.push(puzzleLabel);

      // Derived Puzzle Element (Mirror)
      const puzzleElement: PuzzleElement = {
        id: newId(),
        type: 'puzzle',
        x: cellX,
        y: cellY + labelHeight,
        w: cellW,
        h: cellH - labelHeight,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        showSolution: true,
        mirrorOf: {
          pageId: puzzleInfo.pageId,
          elementId: puzzleInfo.elementId,
        },
      };
      elements.push(puzzleElement);
    });

    solutionPages.push({
      id: pageId,
      role: 'solutions',
      numbering: {
        style: 'arabic',
      },
      elements,
    });
  }

  return solutionPages;
}

/**
 * Creates or updates the solutions section in a document.
 * Idempotent: replaces any existing pages with role 'solutions'.
 */
export function applySolutionsSection(doc: Document): Document {
  const newSolutionPages = generateSolutionsPages(doc);

  // Filter out existing solution pages
  const nonSolutionPages = doc.pages.filter((p) => p.role !== 'solutions');

  // Insert before appendix if exists, else append to the end
  const appendixIdx = nonSolutionPages.findIndex((p) => p.role === 'appendix');
  const pages = [...nonSolutionPages];

  if (appendixIdx !== -1) {
    pages.splice(appendixIdx, 0, ...newSolutionPages);
  } else {
    pages.push(...newSolutionPages);
  }

  return {
    ...doc,
    pages,
    meta: {
      ...doc.meta,
      updatedAt: new Date().toISOString(),
    },
  };
}
