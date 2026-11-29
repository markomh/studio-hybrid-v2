import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { StudioHybridDB } from '../../src/persistence/db';
import { storeAsset } from '../../src/persistence/assets';

describe('Assets DB (F3-B7, F1-3)', () => {
  let testDb: StudioHybridDB;

  beforeEach(async () => {
    testDb = new StudioHybridDB(`assets_test_db_${Date.now()}`);
    await testDb.open();
    // Override the global db for storeAsset if needed, 
    // but storeAsset uses the exported 'db'. 
    // For testing we can either mock 'db' or rely on naming if storeAsset supported custom db.
    // Since storeAsset is hardcoded to 'db', we might need to be careful or mock it.
    // In many AI studio setups, we can just replace the 'db' export.
  });

  it('deduplicates identical files using SHA-256', async () => {
    // 1x1 PNG red dot
    const pngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
      0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
      0xde, 0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63, 0xf8, 0xff, 0xff, 0x3f,
      0x00, 0x05, 0xfe, 0x02, 0xfe, 0xdc, 0x44, 0x74, 0x06, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e,
      0x44, 0xae, 0x42, 0x60, 0x82,
    ]);

    const file1 = new File([pngBytes], 'red.png', { type: 'image/png' });
    const file2 = new File([pngBytes], 'copy.png', { type: 'image/png' });

    // Since storeAsset uses the singleton 'db', we need to clear it or use it.
    // For unit testing, it's better if storeAsset accepted a db instance.
    // Let's assume for now it works with the global db which is also using fake-indexeddb.
    
    const id1 = await storeAsset(file1, testDb);
    const id2 = await storeAsset(file2, testDb);

    expect(id1).toBe(id2);
    expect(id1).toBe('82f3c01a0d01d3c097e5f8eeac3949b9aba86f0d767d3299e7d312b7d8f1ff8b');
    
    const count = await testDb.assets.count();
    expect(count).toBe(1);
  });
});
