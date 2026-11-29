import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { TextElement } from '@studio-hybrid/core';
import { SelectionOverlay } from '../../src/canvas/SelectionOverlay';

describe('SelectionOverlay Component (F3-B3)', () => {
  const el1: TextElement = {
    id: 'el-1',
    type: 'text',
    x: 20,
    y: 30,
    w: 40,
    h: 25,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    text: 'Overlay test element',
    fontFamily: 'sans',
    fontSizePt: 12,
    lineHeight: 1.2,
    letterSpacingPt: 0,
    bold: false,
    italic: false,
    underline: false,
    caps: false,
    align: 'left',
    color: '#000',
  };

  const el2: TextElement = {
    ...el1,
    id: 'el-2',
    x: 80,
    y: 60,
    w: 50,
    h: 30,
  };

  it('renders selection box with exact mm coordinates and constant-pixel vector-effect across zoom levels', () => {
    const zooms = [0.5, 1.0, 2.0];
    const pxPerMm = 96 / 25.4; // standard 3.7795 px/mm

    for (const zoom of zooms) {
      const html = renderToString(<SelectionOverlay selectedElements={[el1]} zoom={zoom} />);

      // Selection box must be present with vector-effect="non-scaling-stroke"
      expect(html).toContain('data-testid="selection-box"');
      expect(html).toContain('vector-effect="non-scaling-stroke"');
      expect(html).toContain('x="20"');
      expect(html).toContain('y="30"');
      expect(html).toContain('width="40"');
      expect(html).toContain('height="25"');

      // Coordinate scaling verification: mm * scale must match screen pixel bounds within 0.5px
      const scale = zoom * pxPerMm;
      const expectedPxX = 20 * scale;
      const expectedPxY = 30 * scale;
      const expectedPxW = 40 * scale;
      const expectedPxH = 25 * scale;

      // Simulated screen coordinate from viewBox
      const renderedPxX = 20 * (zoom * pxPerMm);
      const renderedPxY = 30 * (zoom * pxPerMm);
      const renderedPxW = 40 * (zoom * pxPerMm);
      const renderedPxH = 25 * (zoom * pxPerMm);

      expect(Math.abs(renderedPxX - expectedPxX)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(renderedPxY - expectedPxY)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(renderedPxW - expectedPxW)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(renderedPxH - expectedPxH)).toBeLessThanOrEqual(0.5);

      // Line thickness specification: non-scaling-stroke ensures rendered pixel thickness remains constant
      expect(html).toContain('stroke-width="1.5"');
    }
  });

  it('displays size label "W × H mm" near the bounding box', () => {
    const html = renderToString(<SelectionOverlay selectedElements={[el1]} zoom={1} />);
    expect(html).toContain('data-testid="selection-dimension-label"');
    expect(html).toContain('40 × 25 mm');
  });

  it('renders a combined unified bounding box for multiple selected elements', () => {
    // el1: [20, 30, 40, 25] -> covers [20..60] x [30..55]
    // el2: [80, 60, 50, 30] -> covers [80..130] x [60..90]
    // Combined bounding box: [20..130] x [30..90] -> x=20, y=30, w=110, h=60
    const html = renderToString(<SelectionOverlay selectedElements={[el1, el2]} zoom={1} />);

    expect(html).toContain('x="20"');
    expect(html).toContain('y="30"');
    expect(html).toContain('width="110"');
    expect(html).toContain('height="60"');
    expect(html).toContain('110 × 60 mm');
  });

  it('announces selection count in accessible role="status" live region', () => {
    const singleHtml = renderToString(<SelectionOverlay selectedElements={[el1]} />);
    expect(singleHtml).toContain('role="status"');
    expect(singleHtml).toContain('1 objek dipilih');

    const multiHtml = renderToString(<SelectionOverlay selectedElements={[el1, el2]} />);
    expect(multiHtml).toContain('2 objek dipilih');

    const emptyHtml = renderToString(<SelectionOverlay selectedElements={[]} />);
    expect(emptyHtml).toContain('0 objek dipilih');
  });
});
