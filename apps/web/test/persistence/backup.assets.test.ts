import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { createDocument } from '@studio-hybrid/core';
import { StudioHybridDB } from '../../src/persistence/db';
import { exportBook, importBook } from '../../src/persistence/backup';

describe('Backup Assets (F3-B7, F3-R1)', () => {
  let sourceDb: StudioHybridDB;
  let targetDb: StudioHybridDB;

  beforeEach(async () => {
    sourceDb = new StudioHybridDB(`source_db_${Date.now()}`);
    await sourceDb.open();
    targetDb = new StudioHybridDB(`target_db_${Date.now()}`);
    await targetDb.open();
  });

  it('exports and imports .shbook with assets intact', async () => {
    const doc = createDocument('a4');
    doc.meta.name = 'Test Backup';

    const assetId = '756673620f545a90186177726580f15c0e4871e43c683b55231920803c43493e';
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0, 144, 119, 83, 222, 0, 0, 0, 12, 73, 68, 65, 84, 8, 215, 99, 248, 255, 255, 63, 0, 5, 254, 2, 254, 220, 68, 116, 6, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130]);
    
    await sourceDb.assets.put({
      id: assetId,
      blob: new Blob([pngBytes], { type: 'image/png' }),
      mime: 'image/png',
      bytes: pngBytes.length,
      sha256: assetId,
      widthPx: 1,
      heightPx: 1,
      createdAt: new Date().toISOString(),
    });

    const bookBlob = await exportBook(doc, sourceDb);
    expect(bookBlob).toBeInstanceOf(Blob);

    const { document: importedDoc, assets: importedAssets } = await importBook(bookBlob, targetDb);

    expect(importedDoc.meta.name).toBe('Test Backup');
    expect(importedAssets.length).toBe(1);
    expect(importedAssets[0].id).toBe(assetId);
    
    const dbAsset = await targetDb.assets.get(assetId);
    expect(dbAsset).toBeDefined();
    expect(dbAsset?.bytes).toBe(pngBytes.length);
  });
});
