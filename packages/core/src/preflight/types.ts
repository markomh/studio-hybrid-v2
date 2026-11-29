import { Document } from '../schema';

export type PreflightSeverity = 'error' | 'warning' | 'info';

export const ALL_PREFLIGHT_CODES = [
  'placeholder_text',
  'outside_trim',
  'outside_safe_zone',
  'text_overflow',
  'bleed_needed',
  'empty_page',
  'page_count_invalid',
  'image_low_dpi',
  'cover_barcode_zone_occupied',
  'cover_stale',
  'cover_outside_safe_zone',
  'maze_cell_too_small',
  'wordsearch_word_skipped',
  'wordsearch_cell_too_small',
  'sudoku_clues_off_target',
  'solutions_missing',
  'solution_orphan',
  'worksheet_empty',
] as const;

export type PreflightCode = (typeof ALL_PREFLIGHT_CODES)[number];

/**
 * Backward-compatible level alias for F2-11 tests
 */
export type PreflightLevel = PreflightSeverity;

export type IssueFix =
  | {
      kind: 'moveIntoSafeZone' | 'removeElement';
      elementId: string;
    }
  | {
      kind: 'adjustCoverForSpine';
    };

export interface Issue {
  code: string;
  severity: PreflightSeverity;
  messageKey: string;
  params?: Record<string, string | number>;
  pageId?: string;
  elementId?: string;
  fix?: IssueFix;
  /** Backward compatibility with F2-11 tests */
  level?: PreflightLevel;
  message?: string;
  hint?: string;
}

/**
 * Backward compatibility type alias
 */
export type PreflightIssue = Issue;

export interface AssetMeta {
  assetId: string;
  widthPx: number;
  heightPx: number;
  mime?: string;
}

export interface PreflightOptions {
  target?: 'kdp-interior' | 'kdp-cover';
  assets?: AssetMeta[];
}

export interface PreflightSummary {
  errors: number;
  warnings: number;
  infos: number;
}

export interface PreflightResult {
  issues: Issue[];
  summary: PreflightSummary;
  docHash: string;
  checkedAt: string;
}

export type PreflightRule = (doc: Document, options: PreflightOptions) => Issue[];
