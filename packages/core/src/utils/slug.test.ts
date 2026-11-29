import { describe, it, expect } from 'vitest';
import { slugify } from './slug';

describe('F4-5 Slug Utility', () => {
  it('should format simple project names', () => {
    expect(slugify('My Project')).toBe('my-project');
  });

  it('should handle accents and special characters', () => {
    // requirement from F4-5: "Buku Labirin Mars #1 — Édisi" -> buku-labirin-mars-1-edisi
    expect(slugify('Buku Labirin Mars #1 — Édisi')).toBe('buku-labirin-mars-1-edisi');
  });

  it('should handle leading/trailing spaces and hyphens', () => {
    expect(slugify('  Hello World  ')).toBe('hello-world');
    expect(slugify('--Hello--World--')).toBe('hello-world');
  });

  it('should lowercase everything', () => {
    expect(slugify('UPPERCASE')).toBe('uppercase');
  });

  it('should remove emojis and non-latin symbols', () => {
    expect(slugify('Hello 🚀 World')).toBe('hello-world');
  });
});
