import { db as defaultDb, StudioHybridDB } from './db';

const PALETTE_USAGE_KEY = 'palette_usage';

export type PaletteUsageMap = Record<string, number>;

/**
 * Records an addition/use of a palette item in Dexie settings table.
 */
export async function recordPaletteUsage(
  paletteId: string,
  customDb?: StudioHybridDB
): Promise<void> {
  const database = customDb || defaultDb;
  try {
    const existing = await database.settings.get(PALETTE_USAGE_KEY);
    const map: PaletteUsageMap = (existing?.value as PaletteUsageMap) || {};
    map[paletteId] = (map[paletteId] || 0) + 1;
    await database.settings.put({
      key: PALETTE_USAGE_KEY,
      value: map,
    });
  } catch (err) {
    console.error('Failed to record palette usage:', err);
  }
}

/**
 * Returns palette item IDs ordered by descending frequency of use (max 4).
 */
export async function getMostFrequentPaletteItems(
  limit = 4,
  customDb?: StudioHybridDB
): Promise<string[]> {
  const database = customDb || defaultDb;
  try {
    const record = await database.settings.get(PALETTE_USAGE_KEY);
    if (!record || !record.value) {
      return [];
    }
    const map = record.value as PaletteUsageMap;
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => id)
      .slice(0, limit);
  } catch (err) {
    console.error('Failed to get most frequent palette items:', err);
    return [];
  }
}

/**
 * Returns raw usage counts map.
 */
export async function getPaletteUsage(
  customDb?: StudioHybridDB
): Promise<PaletteUsageMap> {
  const database = customDb || defaultDb;
  try {
    const record = await database.settings.get(PALETTE_USAGE_KEY);
    return (record?.value as PaletteUsageMap) || {};
  } catch (err) {
    console.error('Failed to get palette usage:', err);
    return {};
  }
}

/**
 * Clears palette usage data (e.g. for testing).
 */
export async function clearPaletteUsage(
  customDb?: StudioHybridDB
): Promise<void> {
  const database = customDb || defaultDb;
  try {
    await database.settings.delete(PALETTE_USAGE_KEY);
  } catch (err) {
    console.error('Failed to clear palette usage:', err);
  }
}
