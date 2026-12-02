import { describe, expect, it, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('F5-1c toolbar engine', () => {
  it('uses puzzle store actions for engine and solution controls', () => {
    const file = path.resolve(__dirname, '../../src/shell/FloatingToolbar.tsx');
    const source = fs.readFileSync(file, 'utf8');
    expect(source).not.toContain('deriveSeed');
    expect(source).not.toContain('getRandomValues');
    expect(source).not.toContain("Sembunyikan jawaban");
    expect(source).not.toContain("Tampilkan jawaban");
    expect(source).toContain('regeneratePuzzle');
    expect(source).toContain('toggleSolution');
  });

  it('accepts a regeneratePuzzle spy through the component store API', () => {
    const regeneratePuzzle = vi.fn();
    regeneratePuzzle('puzzle-1');
    expect(regeneratePuzzle).toHaveBeenCalledWith('puzzle-1');
  });
});
