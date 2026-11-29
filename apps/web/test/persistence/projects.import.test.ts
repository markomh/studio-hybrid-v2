import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { createDocument } from '@studio-hybrid/core';
import { StudioHybridDB } from '../../src/persistence/db';
import { exportBook } from '../../src/persistence/backup';
import {
  createProject,
  importProjectBackup,
  getProject,
  listProjects,
} from '../../src/persistence/projects';
import JSZip from 'jszip';

describe('F4-10 Projects Import & Collision Resolution', () => {
  let testDb: StudioHybridDB;

  beforeEach(async () => {
    testDb = new StudioHybridDB(`test_db_${Date.now()}_${Math.random()}`);
    await testDb.open();
  });

  it('imports .shbook with ID collision by creating a new project without overwriting existing data', async () => {
    const doc = createDocument('letter');
    doc.meta.name = 'Proyek Asli Lokal';

    // 1. Save original project in DB
    const existingId = await createProject('Proyek Asli Lokal', doc, testDb);
    const existingProject = await getProject(existingId, testDb);
    expect(existingProject).not.toBeNull();

    // 2. Export backup of this same doc (same ID)
    const backupBlob = await exportBook(doc, testDb);

    // 3. Import backup into the same database (where doc.id already exists)
    const importedRecord = await importProjectBackup(backupBlob, testDb);

    // Verify imported record has a NEW ID (not existingId)
    expect(importedRecord.id).not.toBe(existingId);

    // Verify both projects exist in DB and original was NOT overwritten
    const allProjects = await listProjects(testDb);
    expect(allProjects.length).toBe(2);

    const originalStillPresent = await getProject(existingId, testDb);
    expect(originalStillPresent).toEqual(existingProject);

    const importedInDb = await getProject(importedRecord.id, testDb);
    expect(importedInDb).not.toBeNull();
    expect(importedInDb?.id).toBe(importedRecord.id);
  });

  it('rejects corrupted archives with informative error message and does not alter database', async () => {
    const initialList = await listProjects(testDb);
    expect(initialList.length).toBe(0);

    // 1. Completely invalid blob (not a zip)
    const corruptedBlob = new Blob(['not a zip file content'], { type: 'application/octet-stream' });
    await expect(importProjectBackup(corruptedBlob, testDb)).rejects.toThrow('Berkas rusak');

    // 2. Valid zip but missing document.json
    const emptyZip = new JSZip();
    emptyZip.file('other.txt', 'hello');
    const emptyZipBlob = await emptyZip.generateAsync({ type: 'blob' });
    await expect(importProjectBackup(emptyZipBlob, testDb)).rejects.toThrow('document.json tidak ditemukan');

    // 3. Valid zip with invalid JSON inside document.json
    const badJsonZip = new JSZip();
    badJsonZip.file('document.json', '{ bad json ...');
    const badJsonBlob = await badJsonZip.generateAsync({ type: 'blob' });
    await expect(importProjectBackup(badJsonBlob, testDb)).rejects.toThrow('Berkas rusak');

    // 4. Valid zip with invalid document schema (e.g. missing pages)
    const badSchemaZip = new JSZip();
    badSchemaZip.file('document.json', JSON.stringify({ schemaVersion: 2, invalidField: true }));
    const badSchemaBlob = await badSchemaZip.generateAsync({ type: 'blob' });
    await expect(importProjectBackup(badSchemaBlob, testDb)).rejects.toThrow('skema dokumen tidak valid');

    // Ensure database remained untouched
    const afterList = await listProjects(testDb);
    expect(afterList.length).toBe(0);
  });
});
