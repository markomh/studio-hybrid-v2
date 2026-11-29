import { describe, it, expect } from 'vitest';
import { shapeDefinition, SHAPE_CAPABILITIES } from '../src/registry/shape';

describe('Shape Element Capabilities (F3-B7)', () => {
  it('has exact capabilities matching DATA_MODEL.md', () => {
    expect(SHAPE_CAPABILITIES).toEqual({
      rotate: true,
      flipH: true,
      opacity: true,
      typography: false,
      fill: true,
      stroke: true,
      engine: null,
      solutionKey: false,
    });
    expect(shapeDefinition.capabilities).toEqual(SHAPE_CAPABILITIES);
  });
});
