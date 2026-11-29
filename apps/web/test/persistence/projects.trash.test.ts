import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createDocument } from '@studio-hybrid/core';
import { StudioHybridDB } from '../../src/persistence/db';
import {
  createProject,
  trashProject,
  restoreProject,
  deleteProjectPermanently,
  listProjects,
  listTrash,
  getProject,
  cleanupTrash,
} from '../../src/persistence/projects';

describe('F4-10 Projects Trash & Lifecycle', () => {
  let testDb: StudioHybridDB;

  beforeEach(async () => {
    testDb = new StudioHybridDB(`test_db_${Date.now()}_${Math.random()}`);
    await testDb.open();
    vi.useRealTimers();
  });

  it('moves project to trash; restores with identical content; permanently deletes', async () => {
    const doc = createDocument('letter');
    doc.meta.name = 'Proyek Siklus Hidup';
    const id = await createProject('Proyek Siklus Hidup', doc, testDb);

    const initialProject = await getProject(id, testDb);
    expect(initialProject).not.toBeNull();

    // 1. Hapus -> ada di Sampah, hilang dari daftar aktif
    await trashProject(id, testDb);

    const activeList = await listProjects(testDb);
    expect(activeList.some((p) => p.id === id)).toBe(false);

    const trashList = await listTrash(testDb);
    expect(trashList.length).toBe(1);
    expect(trashList[0].id).toBe(id);
    expect(trashList[0].deletedAt).toBeDefined();

    // 2. Pulihkan -> kembali dengan isi persis sama
    await restoreProject(id, testDb);

    const activeAfterRestore = await listProjects(testDb);
    expect(activeAfterRestore.some((p) => p.id === id)).toBe(true);

    const restoredProject = await getProject(id, testDb);
    expect(restoredProject?.deletedAt).toBeUndefined();
    expect(restoredProject?.document).toEqual(initialProject?.document);
    expect(restoredProject?.name).toBe(initialProject?.name);

    // 3. Hapus permanen
    await deleteProjectPermanently(id, testDb);
    const permanentlyDeleted = await getProject(id, testDb);
    expect(permanentlyDeleted).toBeNull();
    const finalTrash = await listTrash(testDb);
    expect(finalTrash.length).toBe(0);
  });

  it('auto-cleans trash items older than 30 days during cleanupTrash (startup)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });

    const baseTime = new Date('2026-01-01T10:00:00Z');
    vi.setSystemTime(baseTime);

    // Create and trash project 1 (will be 35 days old)
    const doc1 = createDocument('letter');
    doc1.meta.name = 'Item Sampah Tua';
    const id1 = await createProject('Item Sampah Tua', doc1, testDb);
    await trashProject(id1, testDb);

    // Advance 10 days
    vi.setSystemTime(new Date('2026-01-11T10:00:00Z'));

    // Create and trash project 2 (will be 25 days old)
    const doc2 = createDocument('a4');
    doc2.meta.name = 'Item Sampah Segar';
    const id2 = await createProject('Item Sampah Segar', doc2, testDb);
    await trashProject(id2, testDb);

    // Advance to 35 days from baseTime (id1 is 35 days old > 30, id2 is 25 days old < 30)
    vi.setSystemTime(new Date('2026-02-05T10:00:00Z'));

    // Run cleanupTrash
    const cleaned = await cleanupTrash(testDb);
    expect(cleaned).toBe(1);

    // Verify id1 (35 days old) was permanently removed
    const proj1 = await getProject(id1, testDb);
    expect(proj1).toBeNull();

    // Verify id2 (25 days old) is still in trash
    const proj2 = await getProject(id2, testDb);
    expect(proj2).not.toBeNull();
    expect(proj2?.id).toBe(id2);

    vi.useRealTimers();
  });
});
