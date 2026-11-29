import { describe, it, expect } from 'vitest';
import { imageDefinition, IMAGE_CAPABILITIES } from '../src/registry/image';

describe('Image Element Capabilities (F3-B7)', () => {
  it('has exact capabilities matching DATA_MODEL.md', () => {
    expect(IMAGE_CAPABILITIES).toEqual({
      rotate: true,
      flipH: true,
      opacity: true,
      typography: false,
      fill: false,
      stroke: false,
      engine: null,
      solutionKey: false,
    });
    expect(imageDefinition.capabilities).toEqual(IMAGE_CAPABILITIES);
  });
});
