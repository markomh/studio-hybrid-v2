import { describe, it, expect } from 'vitest';
import { migrate, createDocument } from '../src';

describe('Document Migration & Factory (I-7)', () => {
  it('rejects input without schemaVersion', () => {
    const invalidDoc = { id: 'doc-1', meta: {}, pages: [] };
    expect(() => migrate(invalidDoc)).toThrowError(/schemaVersion/);
  });

  it('rejects non-object input', () => {
    expect(() => migrate(null)).toThrowError();
    expect(() => migrate('string')).toThrowError();
  });

  it('migrates version 1 input to version 2', () => {
    const docV1 = {
      schemaVersion: 1,
      id: 'doc-v1',
      meta: {
        name: 'Test',
        trim: { preset: 'letter' as const, widthMm: 215.9, heightMm: 279.4 },
        bleedMm: 3.175,
        paper: 'white' as const,
        colorMode: 'grayscale' as const,
        margins: { topMm: 12.7, bottomMm: 12.7, insideMm: 15.0, outsideMm: 12.7 },
        createdAt: '2026-10-28T00:00:00.000Z',
        updatedAt: '2026-10-28T00:00:00.000Z',
      },
      pages: [],
    };
    const migrated = migrate(docV1);
    expect(migrated.schemaVersion).toBe(2);
    expect(migrated.cover).toBeUndefined();
  });

  it('passes version 2 input directly', () => {
    const doc = createDocument('letter');
    const migrated = migrate(doc);
    expect(migrated).toEqual(doc);
  });

  it('creates Letter document with correct dimensions (215.9 x 279.4 mm) and bleed (3.175 mm)', () => {
    const doc = createDocument('letter');
    expect(doc.meta.trim.widthMm).toBe(215.9);
    expect(doc.meta.trim.heightMm).toBe(279.4);
    expect(doc.meta.bleedMm).toBe(3.175);
  });
});
