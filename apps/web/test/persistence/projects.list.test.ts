import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { createDocument } from '@studio-hybrid/core';
import { StudioHybridDB } from '../../src/persistence/db';
import {
  listProjects,
  listTrash,
  createProject,
  trashProject,
} from '../../src/persistence/projects';

describe('F4-10 Projects List (fake-indexeddb)', () => {
  let testDb: StudioHybridDB;

  beforeEach(async () => {
    testDb = new StudioHybridDB(`test_db_${Date.now()}_${Math.random()}`);
    await testDb.open();
  });

  it('lists active projects sorted descending by updatedAt; excludes soft-deleted (deletedAt) items', async () => {
    const doc1 = createDocument('letter');
    doc1.meta.name = 'Proyek Lama';
    const id1 = await createProject('Proyek Lama', doc1, testDb);

    // Give slight delay or explicit different timestamps
    await new Promise((r) => setTimeout(r, 10));

    const doc2 = createDocument('a4');
    doc2.meta.name = 'Proyek Baru';
    const id2 = await createProject('Proyek Baru', doc2, testDb);

    await new Promise((r) => setTimeout(r, 10));

    const doc3 = createDocument('6x9');
    doc3.meta.name = 'Proyek Terhapus';
    const id3 = await createProject('Proyek Terhapus', doc3, testDb);

    // Trash doc3
    await trashProject(id3, testDb);

    // List projects
    const active = await listProjects(testDb);
    expect(active.length).toBe(2);

    // Verify ordering: newest first (id2 before id1)
    expect(active[0].id).toBe(id2);
    expect(active[0].name).toBe('Proyek Baru');
    expect(active[1].id).toBe(id1);
    expect(active[1].name).toBe('Proyek Lama');

    // Verify deletedAt item does not appear in active projects
    expect(active.some((p) => p.id === id3)).toBe(false);

    // Verify deleted item appears in listTrash
    const trash = await listTrash(testDb);
    expect(trash.length).toBe(1);
    expect(trash[0].id).toBe(id3);
    expect(trash[0].deletedAt).toBeDefined();
  });
});
