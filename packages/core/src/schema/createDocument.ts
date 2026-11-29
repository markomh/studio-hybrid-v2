import { kdpData } from '../book/kdp-data';
import { Document, TrimPresetSchema } from './index';

const PRESET_DIMENSIONS: Record<Exclude<z.infer<typeof TrimPresetSchema>, 'custom'>, { widthMm: number; heightMm: number }> = {
  letter: { widthMm: 215.9, heightMm: 279.4 },
  a4: { widthMm: 210, heightMm: 297 },
  '6x9': { widthMm: 152.4, heightMm: 228.6 },
  '8.5x8.5': { widthMm: 215.9, heightMm: 215.9 },
};

export function createDocument(
  preset: 'letter' | 'a4' | '6x9' | '8.5x8.5' | 'custom' = 'letter',
  customWidthMm?: number,
  customHeightMm?: number
): Document {
  let widthMm = 215.9;
  let heightMm = 279.4;

  if (preset === 'custom' && customWidthMm && customHeightMm) {
    widthMm = customWidthMm;
    heightMm = customHeightMm;
  } else if (preset !== 'custom' && PRESET_DIMENSIONS[preset]) {
    widthMm = PRESET_DIMENSIONS[preset].widthMm;
    heightMm = PRESET_DIMENSIONS[preset].heightMm;
  }

  const now = new Date().toISOString();

  const docId = typeof crypto !== 'undefined' && crypto.randomUUID ? `doc-${crypto.randomUUID()}` : `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const pageId = typeof crypto !== 'undefined' && crypto.randomUUID ? `page-${crypto.randomUUID()}` : `page-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  return {
    schemaVersion: 2,
    id: docId,
    meta: {
      name: 'Buku Baru',
      trim: {
        preset,
        widthMm,
        heightMm,
      },
      bleedMm: kdpData.bleedMm,
      paper: 'white',
      colorMode: 'grayscale',
      margins: {
        topMm: 12.7,
        bottomMm: 12.7,
        insideMm: 15.0,
        outsideMm: 12.7,
      },
      pageNumbers: {
        enabled: true,
        fontSizePt: 9,
        offsetMm: 8,
      },
      createdAt: now,
      updatedAt: now,
    },
    pages: [
      {
        id: pageId,
        role: 'cover',
        elements: [],
      },
    ],
  };
}
import { z } from 'zod';
