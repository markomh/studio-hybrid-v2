import { z } from 'zod';

export const ElementBaseSchema = z.object({
  id: z.string(),
  x: z.number(),
  y: z.number(),
  w: z.number().nonnegative(),
  h: z.number().nonnegative(),
  rotation: z.number(),
  opacity: z.number().min(0).max(1),
  locked: z.boolean(),
  hidden: z.boolean(),
});

export const TextElementSchema = ElementBaseSchema.extend({
  type: z.literal('text'),
  text: z.string(),
  fontFamily: z.enum(['sans', 'serif', 'comic', 'mono']),
  fontSizePt: z.number().positive(),
  lineHeight: z.number().positive(),
  letterSpacingPt: z.number(),
  bold: z.boolean(),
  italic: z.boolean(),
  underline: z.boolean(),
  caps: z.boolean(),
  align: z.enum(['left', 'center', 'right']),
  color: z.string(),
  placeholder: z.boolean().optional(),
});

export const MazeAlgorithmSchema = z.enum(['recursive-backtracker', 'prim', 'kruskal']);
export type MazeAlgorithm = z.infer<typeof MazeAlgorithmSchema>;

export const MazeParamsSchema = z.object({
  kind: z.literal('maze'),
  rows: z.number().int().min(2).max(60),
  cols: z.number().int().min(2).max(60),
  algorithm: MazeAlgorithmSchema,
  wallThicknessMm: z.number().positive(),
  wallColor: z.string(),
  solutionColor: z.string(),
  startIcon: z.string().optional(),
  finishIcon: z.string().optional(),
}).strict();
export type MazeParams = z.infer<typeof MazeParamsSchema>;

export const WordSearchParamsSchema = z.object({
  kind: z.literal('wordsearch'),
  size: z.number().int().min(8).max(20),
  words: z.array(z.string()),
  allowDiagonal: z.boolean(),
  allowReverse: z.boolean(),
}).strict();
export type WordSearchParams = z.infer<typeof WordSearchParamsSchema>;

export const SudokuParamsSchema = z.object({
  kind: z.literal('sudoku'),
  difficulty: z.enum(['easy', 'medium', 'hard']),
}).strict();
export type SudokuParams = z.infer<typeof SudokuParamsSchema>;

export const WorksheetTopicSchema = z.enum(['addition', 'subtraction', 'multiplication', 'pattern']);
export type WorksheetTopic = z.infer<typeof WorksheetTopicSchema>;

export const WorksheetGradeSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
  z.literal('1').transform(() => 1 as const),
  z.literal('2').transform(() => 2 as const),
  z.literal('3').transform(() => 3 as const),
  z.literal('4').transform(() => 4 as const),
  z.literal('5').transform(() => 5 as const),
  z.literal('6').transform(() => 6 as const),
]);
export type WorksheetGrade = z.infer<typeof WorksheetGradeSchema>;

export const WorksheetParamsSchema = z.object({
  kind: z.literal('worksheet'),
  subject: z.string().default('math'),
  topic: WorksheetTopicSchema,
  grade: WorksheetGradeSchema,
  problemCount: z.coerce.number().int().min(1).max(30),
}).strict();
export type WorksheetParams = z.infer<typeof WorksheetParamsSchema>;

export const PuzzleParamsSchema = z.discriminatedUnion('kind', [
  MazeParamsSchema,
  WordSearchParamsSchema,
  SudokuParamsSchema,
  WorksheetParamsSchema,
]);
export type PuzzleParams = z.infer<typeof PuzzleParamsSchema>;
export type PuzzleKind = PuzzleParams['kind'];

export const ImageElementSchema = ElementBaseSchema.extend({
  type: z.literal('image'),
  source: z.union([
    z.object({ kind: z.literal('asset'), assetId: z.string() }),
    z.object({ kind: z.literal('emoji'), char: z.string() }),
    z.object({ kind: z.literal('svg'), ref: z.string() }),
  ]),
  fit: z.enum(['contain', 'cover', 'stretch']),
  flipH: z.boolean(),
  crop: z
    .object({
      x: z.number(),
      y: z.number(),
      w: z.number(),
      h: z.number(),
    })
    .optional(),
});
export type ImageElement = z.infer<typeof ImageElementSchema>;

export const ShapeElementSchema = ElementBaseSchema.extend({
  type: z.literal('shape'),
  shape: z.enum(['rect', 'ellipse', 'line']),
  fill: z.string().nullable(),
  stroke: z.string().nullable(),
  strokeWidthMm: z.number().nonnegative(),
  strokeStyle: z.enum(['solid', 'dashed']),
  cornerRadiusMm: z.number().nonnegative().optional(),
  flipH: z.boolean(),
});
export type ShapeElement = z.infer<typeof ShapeElementSchema>;

export const MirrorOfSchema = z.object({
  pageId: z.string(),
  elementId: z.string(),
});
export type MirrorOf = z.infer<typeof MirrorOfSchema>;

export const PuzzleElementSchema = ElementBaseSchema.extend({
  type: z.literal('puzzle'),
  params: PuzzleParamsSchema.optional(),
  seed: z.number().int().optional(),
  showSolution: z.boolean(),
  mirrorOf: MirrorOfSchema.optional(),
}).refine(
  (el) => {
    if (el.mirrorOf) return true;
    return el.params !== undefined && el.seed !== undefined;
  },
  {
    message: 'Puzzle element must have params and seed unless it has mirrorOf',
  }
);
export type PuzzleElement = z.infer<typeof PuzzleElementSchema>;

export interface GroupElement {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  opacity: number;
  locked: boolean;
  hidden: boolean;
  type: 'group';
  children: Element[];
}

export type Element =
  | TextElement
  | PuzzleElement
  | ImageElement
  | ShapeElement
  | GroupElement;

// Recursive schemas
export const GroupElementSchema: z.ZodType<GroupElement, z.ZodTypeDef, unknown> = z.lazy(() =>
  ElementBaseSchema.extend({
    type: z.literal('group'),
    children: z.array(ElementSchema),
  })
);

export const ElementSchema: z.ZodType<Element, z.ZodTypeDef, unknown> = z.lazy(() =>
  z.union([
    TextElementSchema,
    PuzzleElementSchema,
    ImageElementSchema,
    ShapeElementSchema,
    GroupElementSchema,
  ])
);

export const NumberingSchema = z.object({
  style: z.enum(['arabic', 'roman-lower', 'roman-upper', 'none']),
  start: z.number().int().positive().optional(),
  suppressFirst: z.boolean().optional(),
});
export type Numbering = z.infer<typeof NumberingSchema>;

export const PageNumbersConfigSchema = z.object({
  enabled: z.boolean().default(true),
  fontSizePt: z.number().positive().default(9),
  offsetMm: z.number().positive().default(8),
});
export type PageNumbersConfig = z.infer<typeof PageNumbersConfigSchema>;

export const PageRoleSchema = z.enum(['cover', 'front_matter', 'body', 'solutions', 'appendix']);

export const PageBorderSchema = z.enum(['none', 'simple', 'double', 'rounded', 'dots']);

export const PageSchema = z.object({
  id: z.string(),
  role: PageRoleSchema,
  numbering: NumberingSchema.optional(),
  border: PageBorderSchema.optional(),
  elements: z.array(ElementSchema),
});

export const TrimPresetSchema = z.enum(['letter', 'a4', '6x9', '8.5x8.5', 'custom']);

export const DocumentMetaSchema = z.object({
  name: z.string(),
  trim: z.object({
    preset: TrimPresetSchema,
    widthMm: z.number().positive(),
    heightMm: z.number().positive(),
  }),
  bleedMm: z.number().nonnegative(),
  paper: z.enum(['white', 'cream', 'color']),
  colorMode: z.enum(['color', 'grayscale']),
  margins: z.object({
    topMm: z.number().nonnegative(),
    bottomMm: z.number().nonnegative(),
    insideMm: z.number().nonnegative(),
    outsideMm: z.number().nonnegative(),
  }),
  pageNumbers: PageNumbersConfigSchema.optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const CoverSchema = z.object({
  page: PageSchema,
  spineMm: z.number().positive(),
});
export type Cover = z.infer<typeof CoverSchema>;

export const DocumentSchema = z.object({
  schemaVersion: z.literal(2),
  id: z.string(),
  meta: DocumentMetaSchema,
  pages: z.array(PageSchema),
  cover: CoverSchema.optional(),
}).superRefine((doc, ctx) => {
  for (let pIdx = 0; pIdx < doc.pages.length; pIdx++) {
    const page = doc.pages[pIdx];
    for (let eIdx = 0; eIdx < page.elements.length; eIdx++) {
      const el = page.elements[eIdx];
      const mirrorOf = 'mirrorOf' in el && typeof el.mirrorOf === 'object' && el.mirrorOf !== null
        ? el.mirrorOf as { pageId: string; elementId: string }
        : undefined;
      if (el.type === 'puzzle' && mirrorOf) {
        const sourcePage = doc.pages.find((p) => p.id === mirrorOf.pageId);
        if (sourcePage) {
          const sourceEl = sourcePage.elements.find((e) => e.id === mirrorOf.elementId);
          if (sourceEl && sourceEl.type !== 'puzzle') {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: 'mirrorOf tidak boleh menunjuk ke elemen non-puzzle.',
              path: ['pages', pIdx, 'elements', eIdx, 'mirrorOf'],
            });
          }
        }
      }
    }
  }
});

export type ElementBase = z.infer<typeof ElementBaseSchema>;
export type TextElement = z.infer<typeof TextElementSchema>;
export type Page = z.infer<typeof PageSchema>;
export type DocumentMeta = z.infer<typeof DocumentMetaSchema>;
export type Document = z.infer<typeof DocumentSchema>;
export type PageRole = z.infer<typeof PageRoleSchema>;
