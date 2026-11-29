import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import {
  listDefinitions,
  registerElement,
  unregisterElement,
  ElementDefinition,
  Capabilities,
} from '@studio-hybrid/core';
import { ElementsTab } from '../../../src/shell/left-panel/ElementsTab';

describe('ElementsTab Registry Binding (F3-B6, Invariant I-3)', () => {
  const FAKE_TYPE = 'fake-custom-type';
  const FAKE_PALETTE_ID = 'palette-fake-custom';

  const fakeCapabilities: Capabilities = {
    rotate: false,
    flipH: false,
    opacity: false,
    typography: false,
    fill: false,
    stroke: false,
    engine: null,
    solutionKey: false,
  };

  const fakeDef: ElementDefinition = {
    type: FAKE_TYPE,
    labelKey: 'elements.fake',
    capabilities: fakeCapabilities,
    propertySchema: [],
    palette: [
      {
        id: FAKE_PALETTE_ID,
        category: 'puzzles',
        labelKey: 'elements.fake',
        descriptionKey: 'elements.fakeDesc',
        icon: 'Grid',
        keywords: ['palsu', 'fake'],
        create: (ctx) => ({
          id: 'fake-el-1',
          type: FAKE_TYPE,
          x: ctx.margins.leftMm,
          y: ctx.margins.topMm,
          w: 50,
          h: 50,
          rotation: 0,
          opacity: 1,
          locked: false,
          hidden: false,
        }),
      },
    ],
    createDefault: (ctx) => ({
      id: 'fake-el-1',
      type: FAKE_TYPE,
      x: ctx.margins.leftMm,
      y: ctx.margins.topMm,
      w: 50,
      h: 50,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
    }),
    layout: () => [],
  };

  afterEach(() => {
    unregisterElement(FAKE_TYPE);
  });

  it('renders exactly the set of palette entries defined in core registry (no hardcoded list)', () => {
    const definitions = listDefinitions();
    const expectedPaletteEntries = definitions.flatMap((d) => d.palette);
    expect(expectedPaletteEntries.length).toBeGreaterThan(0);

    const html = renderToString(<ElementsTab onAddItem={() => {}} />);

    // Every palette entry in registry MUST be present in the rendered HTML
    for (const entry of expectedPaletteEntries) {
      expect(html).toContain(`data-testid="palette-item-${entry.id}"`);
    }

    // Must NOT have any placeholder or "Segera" items
    expect(html).not.toContain('Segera');
  });

  it('dynamically registers a fake type to add item and unregisters to remove item WITHOUT modifying panel code', () => {
    // 1. Initial state: fake item does not exist
    const initialHtml = renderToString(<ElementsTab onAddItem={() => {}} />);
    expect(initialHtml).not.toContain(`data-testid="palette-item-${FAKE_PALETTE_ID}"`);

    // 2. Register fake element definition
    registerElement(fakeDef);

    // 3. Render again: fake item must now appear automatically
    const withFakeHtml = renderToString(<ElementsTab onAddItem={() => {}} />);
    expect(withFakeHtml).toContain(`data-testid="palette-item-${FAKE_PALETTE_ID}"`);

    // 4. Unregister fake element definition
    const removed = unregisterElement(FAKE_TYPE);
    expect(removed).toBe(true);

    // 5. Render again: fake item must be removed
    const cleanedHtml = renderToString(<ElementsTab onAddItem={() => {}} />);
    expect(cleanedHtml).not.toContain(`data-testid="palette-item-${FAKE_PALETTE_ID}"`);
  });
});
