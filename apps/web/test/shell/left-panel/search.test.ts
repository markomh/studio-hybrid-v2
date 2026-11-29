import { describe, it, expect } from 'vitest';
import { listDefinitions } from '@studio-hybrid/core';
import { searchPalette, normalizeSearchText } from '../../../src/shell/left-panel/search';
import { i18n } from '../../../src/i18n';

describe('Palette Search (F3-B6, Case & Diacritic Insensitive)', () => {
  const allEntries = listDefinitions().flatMap((d) => d.palette);

  it('normalizes diacritics and case correctly', () => {
    expect(normalizeSearchText('Lábïrîn')).toBe('labirin');
    expect(normalizeSearchText('SUDOKU')).toBe('sudoku');
    expect(normalizeSearchText('  KATA  ')).toBe('kata');
  });

  it('finds Labirin with query "labirin"', () => {
    const results = searchPalette('labirin', allEntries);
    expect(results.length).toBeGreaterThan(0);
    expect(results.some((r) => r.id === 'puzzle-maze')).toBe(true);
  });

  it('finds Labirin with keyword "maze"', () => {
    const results = searchPalette('maze', allEntries);
    expect(results.length).toBeGreaterThan(0);
    expect(results.some((r) => r.id === 'puzzle-maze')).toBe(true);
  });

  it('finds Sudoku with uppercase query "SUDOKU"', () => {
    const results = searchPalette('SUDOKU', allEntries);
    expect(results.length).toBeGreaterThan(0);
    expect(results.some((r) => r.id === 'puzzle-sudoku')).toBe(true);
  });

  it('finds Word Search with keyword "kata"', () => {
    const results = searchPalette('kata', allEntries);
    expect(results.length).toBeGreaterThan(0);
    expect(results.some((r) => r.id === 'puzzle-wordsearch')).toBe(true);
  });

  it('returns empty array on unmatched query and has clear Indonesian no-results message', () => {
    const results = searchPalette('xyznonexistentquery999', allEntries);
    expect(results).toHaveLength(0);
    expect(i18n.panel.noResults).toBe('Tidak ada elemen yang cocok dengan pencarian');
  });
});
