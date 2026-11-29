import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { createDocument, Document } from '@studio-hybrid/core';
import { StudioHybridDB } from '../../src/persistence/db';
import {
  createProject,
  duplicateProject,
  getProject,
} from '../../src/persistence/projects';

function stripAllIds(doc: Document): unknown {
  return {
    ...doc,
    id: undefined,
    meta: {
      ...doc.meta,
      name: undefined,
      updatedAt: undefined,
    },
    pages: doc.pages.map((p) => ({
      ...p,
      id: undefined,
      elements: p.elements.map((el) => {
        if ('children' in el && Array.isArray((el as { children?: unknown }).children)) {
          const groupEl = el as unknown as { children: { id?: string }[] };
          return {
            ...el,
            id: undefined,
            children: groupEl.children.map((ch) => ({ ...ch, id: undefined })),
          };
        }
        return {
          ...el,
          id: undefined,
        };
      }),
    })),
    cover: doc.cover
      ? {
          ...doc.cover,
          page: {
            ...doc.cover.page,
            id: undefined,
            elements: doc.cover.page.elements.map((el) => ({ ...el, id: undefined })),
          },
        }
      : undefined,
  };
}

function collectAllIds(doc: Document): Set<string> {
  const ids = new Set<string>();
  ids.add(doc.id);
  for (const page of doc.pages) {
    ids.add(page.id);
    for (const el of page.elements) {
      ids.add(el.id);
      if ('children' in el && Array.isArray((el as { children?: unknown }).children)) {
        const groupEl = el as unknown as { children: { id: string }[] };
        for (const ch of groupEl.children) {
          ids.add(ch.id);
        }
      }
    }
  }
  if (doc.cover) {
    ids.add(doc.cover.page.id);
    for (const el of doc.cover.page.elements) {
      ids.add(el.id);
    }
  }
  return ids;
}

describe('F4-10 Projects Duplicate (Isolation & New IDs)', () => {
  let testDb: StudioHybridDB;

  beforeEach(async () => {
    testDb = new StudioHybridDB(`test_db_${Date.now()}_${Math.random()}`);
    await testDb.open();
  });

  it('duplicates project with all-new IDs, identical content except IDs, and preserves source unchanged', async () => {
    const doc = createDocument('letter');
    doc.meta.name = 'Buku Sumber Asli';
    doc.pages[0].elements.push({
      id: 'el-text-1',
      type: 'text',
      x: 20,
      y: 20,
      w: 100,
      h: 20,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Halo Dunia',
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

    const sourceId = await createProject('Buku Sumber Asli', doc, testDb);
    const sourceBefore = await getProject(sourceId, testDb);
    expect(sourceBefore).not.toBeNull();

    // Duplicate project
    const duplicatedId = await duplicateProject(sourceId, testDb);
    expect(duplicatedId).not.toBe(sourceId);

    // Verify source project was NOT changed
    const sourceAfter = await getProject(sourceId, testDb);
    expect(sourceAfter).toEqual(sourceBefore);
    expect(sourceAfter?.name).toBe('Buku Sumber Asli');

    // Retrieve duplicated project
    const duplicatedProject = await getProject(duplicatedId, testDb);
    expect(duplicatedProject).not.toBeNull();
    expect(duplicatedProject?.name).toBe('Buku Sumber Asli (Copy)');

    const dupDoc = duplicatedProject!.document;
    const sourceDoc = sourceBefore!.document;

    // Collect IDs
    const sourceIds = collectAllIds(sourceDoc);
    const dupIds = collectAllIds(dupDoc);

    // Verify all IDs in duplicated project are new (no overlapping IDs with source)
    for (const id of dupIds) {
      expect(sourceIds.has(id)).toBe(false);
    }

    // Verify contents are toEqual besides IDs & name/updatedAt
    const strippedSource = stripAllIds(sourceDoc);
    const strippedDup = stripAllIds(dupDoc);
    expect(strippedDup).toEqual(strippedSource);
  });
});
