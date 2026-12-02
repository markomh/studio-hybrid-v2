import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { getDefinition, createRegistry } from '../src/registry';
import { textDefinition } from '../src/registry/text';
import { shapeDefinition } from '../src/registry/shape';

describe('F5-1b registry types', () => {
  it('returns strongly typed text and shape definitions', () => {
    const text = getDefinition('text');
    const shape = getDefinition('shape');

    expect(text?.capabilities.typography).toBe(true);
    expect(shape?.capabilities.fill).toBe(true);
  });

  it('rejects duplicate element types', () => {
    const registry = createRegistry();
    registry.registerElement(textDefinition);
    expect(() => registry.registerElement(textDefinition)).toThrow(/terdaftar/);

    registry.registerElement(shapeDefinition);
    expect(() => registry.registerElement(shapeDefinition)).toThrow(/terdaftar/);
  });

  it('does not contain double casts in core sources', () => {
    const coreSrc = path.resolve(__dirname, '../src');

    function scan(dir: string): string[] {
      return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const file = path.join(dir, entry.name);
        return entry.isDirectory() ? scan(file) : [file];
      });
    }

    for (const file of scan(coreSrc)) {
      if (!/\.[cm]?tsx?$/.test(file)) continue;
      expect(fs.readFileSync(file, 'utf8'), file).not.toContain('as unknown as');
    }
  });
});
