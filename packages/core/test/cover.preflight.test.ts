import { describe, it, expect } from 'vitest';
import { createDocument } from '../src/schema/createDocument';
import { preflight } from '../src/preflight';
import { coverGeometry, adjustCoverForSpine } from '../src/book/cover';
import { spineWidthMm } from '../src/book/spine';
import { TextElement } from '../src/schema';

describe('F4-6 Cover Preflight', () => {
  it('reports cover_barcode_zone_occupied when an element overlaps barcode zone', () => {
    const doc = createDocument('6x9');
    doc.pages = Array.from({ length: 100 }).map((_, i) => ({
      id: `p-${i}`,
      role: 'body',
      elements: [],
    }));

    const geom = coverGeometry(doc.meta, 100);
    const barcode = geom.barcodeRect;

    // Place element directly on barcode
    const barcodeCollidingEl: TextElement = {
      id: 'colliding-text',
      type: 'text',
      x: barcode.x + 2,
      y: barcode.y + 2,
      w: 20,
      h: 10,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: 'Tertutup',
      fontFamily: 'sans',
      fontSizePt: 10,
      lineHeight: 1.2,
      letterSpacingPt: 0,
      bold: false,
      italic: false,
      underline: false,
      caps: false,
      align: 'left',
      color: '#000000',
    };

    doc.cover = {
      page: {
        id: 'cover-page',
        role: 'cover',
        elements: [barcodeCollidingEl],
      },
      spineMm: geom.spineWidthMm,
    };

    const res = preflight(doc);
    const barcodeIssue = res.issues.find((i) => i.code === 'cover_barcode_zone_occupied');
    expect(barcodeIssue).toBeDefined();
    expect(barcodeIssue?.severity).toBe('warning');
  });

  it('reports cover_stale when spine width is out of sync, and resolves after adjustCoverForSpine', () => {
    const doc = createDocument('6x9');
    doc.pages = Array.from({ length: 100 }).map((_, i) => ({
      id: `p-${i}`,
      role: 'body',
      elements: [],
    }));

    const initialSpine = spineWidthMm(100, doc.meta.paper);
    doc.cover = {
      page: {
        id: 'cover-page',
        role: 'cover',
        elements: [],
      },
      spineMm: initialSpine,
    };

    // Add 50 pages to make cover stale
    for (let i = 100; i < 150; i++) {
      doc.pages.push({
        id: `p-${i}`,
        role: 'body',
        elements: [],
      });
    }

    const preflightBefore = preflight(doc);
    const staleIssue = preflightBefore.issues.find((i) => i.code === 'cover_stale');
    expect(staleIssue).toBeDefined();
    expect(staleIssue?.severity).toBe('warning');

    // Run adjustCoverForSpine
    const adjustedDoc = adjustCoverForSpine(doc);
    const preflightAfter = preflight(adjustedDoc);
    const staleIssueAfter = preflightAfter.issues.find((i) => i.code === 'cover_stale');
    expect(staleIssueAfter).toBeUndefined();
  });
});
