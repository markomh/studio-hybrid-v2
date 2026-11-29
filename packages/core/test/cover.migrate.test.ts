import { describe, it, expect } from 'vitest';
import { migrate } from '../src/schema/migrate';
import { createDocument } from '../src/schema/createDocument';
import { DocumentSchema } from '../src/schema';

describe('F4-6 Cover Migration (v1 -> v2)', () => {
  it('migrates schemaVersion 1 document to schemaVersion 2 without data loss', () => {
    const v1Doc = {
      schemaVersion: 1,
      id: 'doc-v1',
      meta: {
        name: 'Buku V1',
        trim: {
          preset: 'letter' as const,
          widthMm: 215.9,
          heightMm: 279.4,
        },
        bleedMm: 3.175,
        paper: 'white' as const,
        colorMode: 'grayscale' as const,
        margins: {
          topMm: 12.7,
          bottomMm: 12.7,
          insideMm: 15.0,
          outsideMm: 12.7,
        },
        createdAt: '2026-10-28T00:00:00.000Z',
        updatedAt: '2026-10-28T00:00:00.000Z',
      },
      pages: [
        {
          id: 'page-1',
          role: 'cover' as const,
          elements: [
            {
              id: 'el-1',
              type: 'text' as const,
              x: 20,
              y: 30,
              w: 100,
              h: 20,
              rotation: 0,
              opacity: 1,
              locked: false,
              hidden: false,
              text: 'Halo Dunia',
              fontFamily: 'sans' as const,
              fontSizePt: 16,
              lineHeight: 1.2,
              letterSpacingPt: 0,
              bold: true,
              italic: false,
              underline: false,
              caps: false,
              align: 'left' as const,
              color: '#000000',
            },
          ],
        },
      ],
    };

    const migrated = migrate(v1Doc);
    expect(migrated.schemaVersion).toBe(2);
    expect(migrated.id).toBe('doc-v1');
    expect(migrated.meta.name).toBe('Buku V1');
    expect(migrated.pages.length).toBe(1);
    expect(migrated.pages[0].elements.length).toBe(1);
    expect(migrated.pages[0].elements[0].id).toBe('el-1');
    expect(migrated.cover).toBeUndefined();
  });

  it('validates and accepts schemaVersion 2 document directly', () => {
    const doc = createDocument('6x9');
    expect(doc.schemaVersion).toBe(2);
    const parsed = migrate(doc);
    expect(parsed.schemaVersion).toBe(2);
    expect(DocumentSchema.safeParse(doc).success).toBe(true);
  });

  it('rejects corrupted document without overwriting or passing invalid state', () => {
    const corruptedDoc = {
      schemaVersion: 1,
      id: 'doc-corrupted',
      meta: {
        name: 'Rusak',
        // trim missing
      },
      pages: [],
    };

    expect(() => migrate(corruptedDoc)).toThrow();
  });

  it('rejects unsupported future schemaVersion', () => {
    const futureDoc = {
      schemaVersion: 99,
      id: 'doc-future',
    };

    expect(() => migrate(futureDoc)).toThrow(/belum didukung/i);
  });
});
