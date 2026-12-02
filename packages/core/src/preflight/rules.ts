import { Document, PuzzleElement, TextElement, ImageElement } from '../schema';
import { Issue, PreflightRule } from './types';
import { MIN_CELL_MM, MIN_LETTER_PT } from '../book/print-constants';
import { generateWordSearch } from '../puzzles/wordsearch';
import { generateSudoku, CLUES } from '../puzzles/sudoku';
import { generateWorksheet } from '../puzzles/worksheet';
import { getElementDefinition } from '../registry';
import { getElementBounds } from '../geometry/bounds';
import { margins } from '../book/margins';
import { kdpData } from '../book/kdp-data';
import { spineWidthMm } from '../book/spine';
import { coverGeometry } from '../book/cover';
import { layout } from '../layout';
import { calculateEffectiveDpi } from '../image';

// Default palette text templates to identify unedited placeholder texts
const DEFAULT_PALETTE_TEXTS = [
  'Judul Halaman',
  'Petunjuk: Selesaikan aktivitas berikut...',
  'Ketik teks di sini...',
];

/**
 * 1. placeholder_text (galat):
 * Elemen teks dengan placeholder: true atau berisi teks bawaan palet.
 */
export const checkPlaceholderText: PreflightRule = (doc) => {
  const issues: Issue[] = [];
  for (const page of doc.pages) {
    for (const el of page.elements) {
      if (el.type === 'text') {
        const textEl = el as TextElement;
        const isPlaceholder =
          textEl.placeholder === true ||
          DEFAULT_PALETTE_TEXTS.includes(textEl.text.trim());

        if (isPlaceholder) {
          issues.push({
            code: 'placeholder_text',
            severity: 'error',
            messageKey: 'preflight.placeholder_text',
            params: { text: textEl.text },
            pageId: page.id,
            elementId: textEl.id,
            fix: { kind: 'removeElement', elementId: textEl.id },
            level: 'error',
          });
        }
      }
    }
  }
  return issues;
};

/**
 * 2. outside_trim (galat):
 * Kotak elemen sepenuhnya di luar trim.
 */
export const checkOutsideTrim: PreflightRule = (doc) => {
  const issues: Issue[] = [];
  const trimW = doc.meta.trim.widthMm;
  const trimH = doc.meta.trim.heightMm;

  for (const page of doc.pages) {
    for (const el of page.elements) {
      const bounds = getElementBounds(el);
      // Completely outside: right <= 0 OR left >= trimW OR bottom <= 0 OR top >= trimH
      const isCompletelyOutside =
        bounds.x + bounds.w <= 0 ||
        bounds.x >= trimW ||
        bounds.y + bounds.h <= 0 ||
        bounds.y >= trimH;

      if (isCompletelyOutside) {
        issues.push({
          code: 'outside_trim',
          severity: 'error',
          messageKey: 'preflight.outside_trim',
          params: { x: bounds.x, y: bounds.y },
          pageId: page.id,
          elementId: el.id,
          fix: { kind: 'moveIntoSafeZone', elementId: el.id },
          level: 'error',
        });
      }
    }
  }
  return issues;
};

/**
 * 3. outside_safe_zone (galat untuk teks, peringatan untuk lainnya):
 * Kotak elemen menembus margin aman halaman (memakai margins).
 * Catatan: Hanya memeriksa elemen yang berada di dalam trim (tidak completely outside).
 */
export const checkOutsideSafeZone: PreflightRule = (doc) => {
  const issues: Issue[] = [];
  const trimW = doc.meta.trim.widthMm;
  const trimH = doc.meta.trim.heightMm;

  for (let pageIdx = 0; pageIdx < doc.pages.length; pageIdx++) {
    const page = doc.pages[pageIdx];
    const pageMargins = margins(doc, pageIdx);

    const safeMinX = pageMargins.leftMm;
    const safeMaxX = trimW - pageMargins.rightMm;
    const safeMinY = pageMargins.topMm;
    const safeMaxY = trimH - pageMargins.bottomMm;

    for (const el of page.elements) {
      const bounds = getElementBounds(el);

      // Skip if completely outside trim (handled by outside_trim)
      const isCompletelyOutside =
        bounds.x + bounds.w <= 0 ||
        bounds.x >= trimW ||
        bounds.y + bounds.h <= 0 ||
        bounds.y >= trimH;
      if (isCompletelyOutside) continue;

      // Breaches safe boundary
      const breaches =
        bounds.x < safeMinX - 1e-4 ||
        bounds.x + bounds.w > safeMaxX + 1e-4 ||
        bounds.y < safeMinY - 1e-4 ||
        bounds.y + bounds.h > safeMaxY + 1e-4;

      if (breaches) {
        const severity = el.type === 'text' ? 'error' : 'warning';
        issues.push({
          code: 'outside_safe_zone',
          severity,
          messageKey: 'preflight.outside_safe_zone',
          params: { type: el.type },
          pageId: page.id,
          elementId: el.id,
          fix: { kind: 'moveIntoSafeZone', elementId: el.id },
          level: severity,
        });
      }
    }
  }
  return issues;
};

/**
 * 4. text_overflow (galat):
 * layout melaporkan teks melebihi kotaknya.
 */
export const checkTextOverflow: PreflightRule = (doc) => {
  const issues: Issue[] = [];

  for (const page of doc.pages) {
    const layoutRes = layout(doc, page.id);
    for (const primitive of layoutRes.primitives) {
      if (primitive.kind === 'text' && primitive.overflow) {
        issues.push({
          code: 'text_overflow',
          severity: 'error',
          messageKey: 'preflight.text_overflow',
          params: { text: primitive.text },
          pageId: page.id,
          elementId: primitive.elementId,
          level: 'error',
        });
      }
    }
  }
  return issues;
};

/**
 * 5. bleed_needed (peringatan):
 * gambar atau bentuk menyentuh tepi trim (jarak < 0,5 mm) padahal bleed dokumen 0.
 */
export const checkBleedNeeded: PreflightRule = (doc) => {
  const issues: Issue[] = [];
  if (doc.meta.bleedMm > 0) {
    return issues;
  }

  const trimW = doc.meta.trim.widthMm;
  const trimH = doc.meta.trim.heightMm;

  for (const page of doc.pages) {
    for (const el of page.elements) {
      if (el.type === 'image' || el.type === 'shape') {
        const bounds = getElementBounds(el);

        // Check distance to edges
        const distLeft = Math.abs(bounds.x);
        const distTop = Math.abs(bounds.y);
        const distRight = Math.abs(trimW - (bounds.x + bounds.w));
        const distBottom = Math.abs(trimH - (bounds.y + bounds.h));

        const touchesEdge =
          distLeft < 0.5 || distTop < 0.5 || distRight < 0.5 || distBottom < 0.5;

        if (touchesEdge) {
          issues.push({
            code: 'bleed_needed',
            severity: 'warning',
            messageKey: 'preflight.bleed_needed',
            params: { type: el.type },
            pageId: page.id,
            elementId: el.id,
            level: 'warning',
          });
        }
      }
    }
  }
  return issues;
};

/**
 * 6. empty_page (peringatan):
 * halaman peran body tanpa elemen.
 */
export const checkEmptyPage: PreflightRule = (doc) => {
  const issues: Issue[] = [];
  for (const page of doc.pages) {
    if (page.role === 'body' && page.elements.length === 0) {
      issues.push({
        code: 'empty_page',
        severity: 'warning',
        messageKey: 'preflight.empty_page',
        params: { pageId: page.id },
        pageId: page.id,
        level: 'warning',
      });
    }
  }
  return issues;
};

/**
 * 7. page_count_invalid (galat):
 * jumlah halaman di luar [minPages, maxPages] dari data KDP.
 */
export const checkPageCountInvalid: PreflightRule = (doc) => {
  const issues: Issue[] = [];
  const count = doc.pages.length;
  if (count < kdpData.minPages || count > kdpData.maxPages) {
    issues.push({
      code: 'page_count_invalid',
      severity: 'error',
      messageKey: 'preflight.page_count_invalid',
      params: { count, min: kdpData.minPages, max: kdpData.maxPages },
      level: 'error',
    });
  }
  return issues;
};

/**
 * 8. image_low_dpi (peringatan < 300 dpi, galat < 150 dpi):
 * dihitung dari effectiveDpi (B7).
 */
export const checkImageLowDpi: PreflightRule = (doc, options) => {
  const issues: Issue[] = [];
  const assetsMap = new Map<string, { widthPx: number; heightPx: number }>();
  if (options.assets) {
    for (const a of options.assets) {
      assetsMap.set(a.assetId, a);
    }
  }

  for (const page of doc.pages) {
    for (const el of page.elements) {
      if (el.type === 'image') {
        const img = el as ImageElement;
        if (img.source.kind === 'asset') {
          const asset = assetsMap.get(img.source.assetId);
          if (asset && asset.widthPx) {
            const dpi = calculateEffectiveDpi(asset.widthPx, img.w);
            if (dpi < 150) {
              issues.push({
                code: 'image_low_dpi',
                severity: 'error',
                messageKey: 'preflight.image_low_dpi',
                params: { dpi },
                pageId: page.id,
                elementId: img.id,
                level: 'error',
              });
            } else if (dpi < 300) {
              issues.push({
                code: 'image_low_dpi',
                severity: 'warning',
                messageKey: 'preflight.image_low_dpi',
                params: { dpi },
                pageId: page.id,
                elementId: img.id,
                level: 'warning',
              });
            }
          }
        }
      }
    }
  }
  return issues;
};

/**
 * 9. Target kdp-cover rules:
 * - cover_barcode_zone_occupied (warning)
 * - cover_stale (warning)
 * - cover_outside_safe_zone (warning)
 */
export const checkCoverRules: PreflightRule = (doc, options) => {
  const issues: Issue[] = [];
  const coverPage = doc.cover ? doc.cover.page : (options.target === 'kdp-cover' ? doc.pages.find((p) => p.role === 'cover') : undefined);
  if (!coverPage) return issues;

  const pageCount = doc.pages.length;
  const geometry = coverGeometry(doc.meta, pageCount);
  const barcode = geometry.barcodeRect;

  // 1. Check barcode zone occupation
  for (const el of coverPage.elements) {
    const bounds = getElementBounds(el);
    // Intersection test with barcode rect
    const overlapsBarcode = !(
      bounds.x + bounds.w <= barcode.x ||
      bounds.x >= barcode.x + barcode.w ||
      bounds.y + bounds.h <= barcode.y ||
      bounds.y >= barcode.y + barcode.h
    );

    if (overlapsBarcode) {
      issues.push({
        code: 'cover_barcode_zone_occupied',
        severity: 'warning',
        messageKey: 'preflight.cover_barcode_zone_occupied',
        params: { elementId: el.id },
        pageId: coverPage.id,
        elementId: el.id,
        level: 'warning',
      });
    }
  }

  // 2. Check cover_stale (if spine changed)
  const currentSpineMm = spineWidthMm(pageCount, doc.meta.paper === 'cream' ? 'cream' : 'white');
  const legacyMeta = doc.meta as typeof doc.meta & { coverSpineMm?: number }; 
  const storedSpineMm = doc.cover?.spineMm ?? legacyMeta.coverSpineMm;
  if (storedSpineMm !== undefined && Math.abs(storedSpineMm - currentSpineMm) > 0.01) {
    issues.push({
      code: 'cover_stale',
      severity: 'warning',
      messageKey: 'preflight.cover_stale',
      params: { currentSpineMm: Number(currentSpineMm.toFixed(2)), storedSpineMm: Number(storedSpineMm.toFixed(2)) },
      pageId: coverPage.id,
      level: 'warning',
      fix: { kind: 'adjustCoverForSpine' },
    });
  }

  // 3. Check cover_outside_safe_zone (elements near cover wrap boundaries)
  const coverSafeMm = kdpData.coverSafeMm;
  for (const el of coverPage.elements) {
    const bounds = getElementBounds(el);
    const outsideSafe =
      bounds.x < coverSafeMm ||
      bounds.y < coverSafeMm ||
      bounds.x + bounds.w > geometry.wrapTrimWidthMm - coverSafeMm ||
      bounds.y + bounds.h > geometry.trimHeightMm - coverSafeMm;

    if (outsideSafe) {
      issues.push({
        code: 'cover_outside_safe_zone',
        severity: 'warning',
        messageKey: 'preflight.cover_outside_safe_zone',
        params: { elementId: el.id },
        pageId: coverPage.id,
        elementId: el.id,
        level: 'warning',
      });
    }
  }

  return issues;
};

/**
 * 10. Puzzle preflight rules from F2-11
 */
export function checkMazeCellTooSmall(doc: Document): Issue[] {
  const issues: Issue[] = [];
  for (const page of doc.pages) {
    for (const el of page.elements) {
      if (el.type === 'puzzle') {
        const puzzle = el as PuzzleElement;
        if (puzzle.params?.kind === 'maze') {
          const { rows, cols } = puzzle.params;
          const cellSize = Math.min(puzzle.w / cols, puzzle.h / rows);
          if (cellSize < MIN_CELL_MM) {
            issues.push({
              code: 'maze_cell_too_small',
              severity: 'warning',
              messageKey: 'preflight.maze_cell_too_small',
              params: { cellSize: Number(cellSize.toFixed(1)) },
              pageId: page.id,
              elementId: puzzle.id,
              level: 'warning',
              message: `Ukuran sel labirin (${cellSize.toFixed(1)} mm) terlalu kecil untuk dicetak dengan jelas.`,
              hint: 'Perbesar ukuran labirin atau kurangi jumlah baris dan kolom agar mudah diisi pensil.',
            });
          }
        }
      }
    }
  }
  return issues;
}

export function checkWordSearchWordSkipped(doc: Document): Issue[] {
  const issues: Issue[] = [];
  for (const page of doc.pages) {
    for (const el of page.elements) {
      if (el.type === 'puzzle') {
        const puzzle = el as PuzzleElement;
        if (puzzle.params?.kind === 'wordsearch') {
          const { size, words, allowDiagonal, allowReverse } = puzzle.params;
          const seed = puzzle.seed ?? 123;
          const ws = generateWordSearch({
            size,
            words: words || [],
            allowDiagonal: !!allowDiagonal,
            allowReverse: !!allowReverse,
            seed,
          });

          if (ws.skipped && ws.skipped.length > 0) {
            const skippedWords = ws.skipped.map((s) => s.word);
            issues.push({
              code: 'wordsearch_word_skipped',
              severity: 'error',
              messageKey: 'preflight.wordsearch_word_skipped',
              params: { words: skippedWords.join(', ') },
              pageId: page.id,
              elementId: puzzle.id,
              level: 'error',
              message: `Ada kata yang tidak muat ke dalam kisi pencarian kata (${skippedWords.join(', ')}).`,
              hint: 'Perbesar ukuran kisi atau ganti kata yang terlalu panjang.',
            });
          }
        }
      }
    }
  }
  return issues;
}

export function checkWordSearchCellTooSmall(doc: Document): Issue[] {
  const issues: Issue[] = [];
  for (const page of doc.pages) {
    for (const el of page.elements) {
      if (el.type === 'puzzle') {
        const puzzle = el as PuzzleElement;
        if (puzzle.params?.kind === 'wordsearch') {
          const { size } = puzzle.params;
          const cellSize = Math.min(puzzle.w / size, puzzle.h / size);
          const fontSizePt = Math.min(14, cellSize * 2.5);

          if (fontSizePt < MIN_LETTER_PT) {
            issues.push({
              code: 'wordsearch_cell_too_small',
              severity: 'warning',
              messageKey: 'preflight.wordsearch_cell_too_small',
              params: { fontSizePt: Number(fontSizePt.toFixed(1)) },
              pageId: page.id,
              elementId: puzzle.id,
              level: 'warning',
              message: `Ukuran huruf pada pencarian kata (${fontSizePt.toFixed(1)} pt) terlalu kecil untuk dibaca.`,
              hint: 'Perbesar ukuran elemen atau kurangi jumlah baris dan kolom kotak pencarian kata.',
            });
          }
        }
      }
    }
  }
  return issues;
}

export function checkSudokuCluesOffTarget(doc: Document): Issue[] {
  const issues: Issue[] = [];
  for (const page of doc.pages) {
    for (const el of page.elements) {
      if (el.type === 'puzzle') {
        const puzzle = el as PuzzleElement;
        if (puzzle.params?.kind === 'sudoku') {
          const { difficulty } = puzzle.params;
          const seed = puzzle.seed ?? 123;
          const sudoku = generateSudoku({
            difficulty: (difficulty as 'easy' | 'medium' | 'hard') || 'medium',
            seed,
          });

          const targetClues = CLUES[difficulty as 'easy' | 'medium' | 'hard'] || 30;
          if (sudoku.actualClues !== targetClues) {
            issues.push({
              code: 'sudoku_clues_off_target',
              severity: 'info',
              messageKey: 'preflight.sudoku_clues_off_target',
              params: { actualClues: sudoku.actualClues, targetClues },
              pageId: page.id,
              elementId: puzzle.id,
              level: 'info',
              message: `Jumlah petunjuk angka pada teka-teki sudoku (${sudoku.actualClues}) berbeda dari target (${targetClues}).`,
              hint: 'Acak ulang teka-teki untuk mendapatkan kombinasi petunjuk yang sesuai tingkat kesulitan.',
            });
          }
        }
      }
    }
  }
  return issues;
}

export function checkSolutionsMissing(doc: Document): Issue[] {
  const issues: Issue[] = [];
  const solutionPages = doc.pages.filter((p) => p.role === 'solutions');
  if (solutionPages.length === 0) {
    return issues;
  }

  const coveredSourceElementIds = new Set<string>();
  for (const solPage of solutionPages) {
    for (const el of solPage.elements) {
      if (el.type === 'puzzle') {
        const p = el as PuzzleElement;
        if (p.mirrorOf?.elementId) {
          coveredSourceElementIds.add(p.mirrorOf.elementId);
        }
      }
    }
  }

  for (const page of doc.pages) {
    if (page.role === 'solutions') continue;

    for (const el of page.elements) {
      if (el.type === 'puzzle') {
        const def = getElementDefinition(el);
        if (def?.capabilities.solutionKey) {
          if (!coveredSourceElementIds.has(el.id)) {
            issues.push({
              code: 'solutions_missing',
              severity: 'error',
              messageKey: 'preflight.solutions_missing',
              params: { elementId: el.id },
              pageId: page.id,
              elementId: el.id,
              level: 'error',
              message: 'Buku memiliki bagian kunci jawaban, namun teka-teki ini belum memiliki solusi.',
              hint: 'Perbarui bagian kunci jawaban lewat panel halaman agar solusi teka-teki ini disertakan.',
            });
          }
        }
      }
    }
  }
  return issues;
}

export function checkSolutionOrphan(doc: Document): Issue[] {
  const issues: Issue[] = [];
  for (const page of doc.pages) {
    for (const el of page.elements) {
      if (el.type === 'puzzle') {
        const p = el as PuzzleElement;
        if (p.mirrorOf) {
          const sourcePage = doc.pages.find((pg) => pg.id === p.mirrorOf!.pageId);
          const sourceEl = sourcePage?.elements.find((e) => e.id === p.mirrorOf!.elementId);

          if (!sourceEl || sourceEl.type !== 'puzzle') {
            issues.push({
              code: 'solution_orphan',
              severity: 'error',
              messageKey: 'preflight.solution_orphan',
              params: { mirrorElementId: p.mirrorOf.elementId },
              pageId: page.id,
              elementId: p.id,
              level: 'error',
              message: 'Kunci jawaban ini kehilangan teka-teki sumber yang dirujuk.',
              hint: 'Hapus elemen kunci jawaban ini atau buat ulang bagian kunci jawaban.',
            });
          }
        }
      }
    }
  }
  return issues;
}

export function checkWorksheetEmpty(doc: Document): Issue[] {
  const issues: Issue[] = [];
  for (const page of doc.pages) {
    for (const el of page.elements) {
      if (el.type === 'puzzle') {
        const puzzle = el as PuzzleElement;
        if (puzzle.params?.kind === 'worksheet') {
          const { problemCount, topic, grade } = puzzle.params;
          const seed = puzzle.seed ?? 123;

          let problemsLen = 0;
          try {
            const ws = generateWorksheet({
              topic,
              grade,
              problemCount: problemCount || 0,
              seed,
            });
            problemsLen = ws.problems?.length || 0;
          } catch {
            problemsLen = 0;
          }

          if (problemsLen === 0 || !problemCount || problemCount <= 0) {
            issues.push({
              code: 'worksheet_empty',
              severity: 'error',
              messageKey: 'preflight.worksheet_empty',
              params: { problemCount: problemCount || 0 },
              pageId: page.id,
              elementId: puzzle.id,
              level: 'error',
              message: 'Lembar latihan matematika belum memiliki butir soal.',
              hint: 'Atur jumlah soal minimal satu butir pada panel properti.',
            });
          }
        }
      }
    }
  }
  return issues;
}

export const PUZZLE_PREFLIGHT_RULES = [
  checkMazeCellTooSmall,
  checkWordSearchWordSkipped,
  checkWordSearchCellTooSmall,
  checkSudokuCluesOffTarget,
  checkSolutionsMissing,
  checkSolutionOrphan,
  checkWorksheetEmpty,
];

export function runPuzzlePreflight(doc: Document): Issue[] {
  const issues: Issue[] = [];
  for (const rule of PUZZLE_PREFLIGHT_RULES) {
    issues.push(...rule(doc));
  }
  return issues;
}

export const ALL_PREFLIGHT_RULES: PreflightRule[] = [
  checkPlaceholderText,
  checkOutsideTrim,
  checkOutsideSafeZone,
  checkTextOverflow,
  checkBleedNeeded,
  checkEmptyPage,
  checkPageCountInvalid,
  checkImageLowDpi,
  checkCoverRules,
  ...PUZZLE_PREFLIGHT_RULES,
];
