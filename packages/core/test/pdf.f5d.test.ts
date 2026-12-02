import { describe, it, expect, afterAll } from 'vitest';
import {
  createDocument,
  renderPdf,
  registerElement,
  unregisterElement,
  UnsupportedPrimitiveError,
  type ElementDefinition,
  type Element,
  type LayoutPrimitive,
} from '../src';

describe('F5-1d PDF vector and primitive handling', () => {
  const fakeType = '__f5d_pdf_fake__';

  afterAll(() => {
    unregisterElement(fakeType);
  });

  function createFakeDefinition(layout: (elementId: string) => LayoutPrimitive[]): ElementDefinition {
    return {
      type: fakeType,
      labelKey: 'test.fake',
      capabilities: {
        rotate: false,
        flipH: false,
        opacity: false,
        typography: false,
        fill: false,
        stroke: false,
        engine: null,
        solutionKey: false,
      },
      propertySchema: [],
      palette: [],
      createDefault: () => ({ id: 'fake', type: fakeType, x: 0, y: 0, w: 10, h: 10, rotation: 0, opacity: 1, locked: false, hidden: false }) as Element,
      layout: (el) => layout(el.id),
    };
  }

  it('throws UnsupportedPrimitiveError with kind and element id for unknown primitive', async () => {
    unregisterElement(fakeType);
    registerElement(createFakeDefinition((elementId) => [{ kind: 'fake', elementId } as unknown as LayoutPrimitive]));
    const doc = createDocument('a5');
    doc.pages[0].elements = [{ id: 'unsupported-element', type: fakeType, x: 10, y: 10, w: 20, h: 20, rotation: 0, opacity: 1, locked: false, hidden: false } ] as unknown as Element[];

    await expect(renderPdf(doc)).rejects.toMatchObject({
      name: 'UnsupportedPrimitiveError',
      kind: 'fake',
      elementId: 'unsupported-element',
    } as Partial<UnsupportedPrimitiveError>);
  });

  it('skips primitives marked export false', async () => {
    unregisterElement(fakeType);
    registerElement(createFakeDefinition(() => [{ kind: 'line', elementId: 'hidden-element', x1: 0, y1: 0, x2: 30, y2: 30, stroke: '#000000', strokeWidth: 1, export: false }]));
    const doc = createDocument('a5');
    doc.pages[0].elements = [{ id: 'hidden-element', type: fakeType, x: 10, y: 10, w: 20, h: 20, rotation: 0, opacity: 1, locked: false, hidden: false }] as unknown as Element[];

    await expect(renderPdf(doc)).resolves.toBeInstanceOf(Uint8Array);
  });
});
