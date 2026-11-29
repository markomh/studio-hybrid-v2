import { PaletteEntry } from '@studio-hybrid/core';
import { t } from '../../i18n';

/**
 * Normalizes text for search comparison:
 * - Lowercase
 * - Strips diacritics / accents (e.g. é -> e, ä -> a)
 * - Trims excess whitespace
 */
export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/**
 * Searches palette entries by label and keywords.
 * Case-insensitive and diacritic-insensitive.
 */
export function searchPalette(
  query: string,
  entries: PaletteEntry[]
): PaletteEntry[] {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) {
    return entries;
  }

  return entries.filter((entry) => {
    const label = t(entry.labelKey);
    const normalizedLabel = normalizeSearchText(label);

    if (normalizedLabel.includes(normalizedQuery)) {
      return true;
    }

    return entry.keywords.some((kw) => {
      const normalizedKeyword = normalizeSearchText(kw);
      return normalizedKeyword.includes(normalizedQuery);
    });
  });
}
