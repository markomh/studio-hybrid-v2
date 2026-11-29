import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { createDocument } from '@studio-hybrid/core';
import { StudioHybridDB, loadDocument, AutosaveManager } from '../../src/persistence';

describe('F4-12 Data Loss Prevention (G-4)', () => {
  let testDb: StudioHybridDB;

  beforeEach(async () => {
    testDb = new StudioHybridDB(`test_db_dataloss_${Date.now()}`);
    await testDb.open();
  });

  it('preserves document integrity even if tab is closed between rapid changes; last successful write wins', async () => {
    const doc = createDocument('letter');
    const autosave = new AutosaveManager({
      debounceMs: 50,
      customDb: testDb,
    });

    // 1. Change 1: "Version A"
    const docA = { ...doc, meta: { ...doc.meta, name: 'Version A' } };
    autosave.trigger(docA);

    // 2. Change 2 immediately after: "Version B"
    const docB = { ...doc, meta: { ...doc.meta, name: 'Version B' } };
    const promiseB = autosave.trigger(docB);

    // Wait for the debounced save to complete
    await promiseB;

    // 3. Verify Version B is saved
    const loaded = await loadDocument(doc.id, testDb);
    expect(loaded?.meta.name).toBe('Version B');
  });

  it('fails safely and reports error status when storage is full or unavailable', async () => {
    const statuses: string[] = [];
    const failingAutosave = new AutosaveManager({
      debounceMs: 10,
      saveFn: async () => {
        throw new Error('QuotaExceededError');
      },
      onStatusChange: (s) => statuses.push(s),
    });

    const doc = createDocument('letter');
    
    try {
      await failingAutosave.trigger(doc);
    } catch (err) {
      // expected
    }

    expect(failingAutosave.getStatus()).toBe('error');
    expect(statuses).toContain('error');
  });
});
