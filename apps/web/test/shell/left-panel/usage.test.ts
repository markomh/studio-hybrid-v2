import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { StudioHybridDB } from '../../../src/persistence/db';
import {
  recordPaletteUsage,
  getMostFrequentPaletteItems,
  getPaletteUsage,
} from '../../../src/persistence/settings';

describe('Palette Usage & Most Frequent Persistence (F3-B6, Dexie Settings)', () => {
  const dbName = `test_usage_${Date.now()}_${Math.random()}`;
  let testDb: StudioHybridDB;

  beforeEach(async () => {
    testDb = new StudioHybridDB(dbName);
    await testDb.open();
  });

  it('adding Labirin twice and Text once sorts Labirin first and persists across reloads', async () => {
    // 1. Add Labirin 2x
    await recordPaletteUsage('puzzle-maze', testDb);
    await recordPaletteUsage('puzzle-maze', testDb);

    // 2. Add Text 1x
    await recordPaletteUsage('text-heading', testDb);

    // 3. Verify counts
    const usage = await getPaletteUsage(testDb);
    expect(usage['puzzle-maze']).toBe(2);
    expect(usage['text-heading']).toBe(1);

    // 4. Verify most frequent items order (Labirin first, max 4)
    const mostFrequent = await getMostFrequentPaletteItems(4, testDb);
    expect(mostFrequent).toEqual(['puzzle-maze', 'text-heading']);
    expect(mostFrequent[0]).toBe('puzzle-maze');

    // 5. Simulate reload by opening a new DB connection to the same name
    testDb.close();
    const reloadedDb = new StudioHybridDB(dbName);
    await reloadedDb.open();

    const reloadedFrequent = await getMostFrequentPaletteItems(4, reloadedDb);
    expect(reloadedFrequent).toEqual(['puzzle-maze', 'text-heading']);
    expect(reloadedFrequent[0]).toBe('puzzle-maze');

    const reloadedUsage = await getPaletteUsage(reloadedDb);
    expect(reloadedUsage['puzzle-maze']).toBe(2);
    expect(reloadedUsage['text-heading']).toBe(1);

    reloadedDb.close();
  });
});
