import { db, AssetRecord } from './db';
import { validateImage } from '@studio-hybrid/core';

/**
 * Validates and stores an image file in the assets table.
 * Deduplicates by SHA-256.
 * Returns the assetId (SHA-256 hex).
 */
export async function storeAsset(file: File, customDb = db): Promise<string> {
  const buffer = new Uint8Array(await file.arrayBuffer());
  const validation = validateImage(buffer);

  if (!validation.valid) {
    // These keys map to i18n.image.*
    throw new Error(validation.error || 'image.invalidFormat');
  }

  // Calculate SHA-256 for deduplication and ID
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const sha256 = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

  // Check if exists
  const existing = await customDb.assets.get(sha256);
  if (existing) {
    return existing.id;
  }

  const record: AssetRecord = {
    id: sha256,
    blob: new Blob([buffer], { type: validation.mime }),
    mime: validation.mime!,
    bytes: buffer.length,
    sha256,
    widthPx: validation.widthPx,
    heightPx: validation.heightPx,
    createdAt: new Date().toISOString(),
  };

  await customDb.assets.add(record);
  return record.id;
}

/**
 * Retrieves an asset record by ID.
 */
export async function getAsset(id: string, customDb = db): Promise<AssetRecord | undefined> {
  return customDb.assets.get(id);
}

/**
 * Bulk retrieves asset records.
 */
export async function getAssets(ids: string[], customDb = db): Promise<AssetRecord[]> {
  return customDb.assets.where('id').anyOf(ids).toArray();
}
