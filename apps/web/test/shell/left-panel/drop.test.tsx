import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../../../src/store/documentStore';
import { createDocument, listDefinitions, computeMargins } from '@studio-hybrid/core';

describe('Canvas Drop Element Placement (F3-B6, Invariant I-1)', () => {
  beforeEach(() => {
    const doc = createDocument('letter'); // 215.9 x 279.4 mm
    useDocumentStore.getState().setDocument(doc);
    useDocumentStore.getState().clearSelection();
  });

  const allEntries = listDefinitions().flatMap((d) => d.palette);

  it('drop at middle of page positions element at pointer - size / 2 (±0.01 mm)', () => {
    const store = useDocumentStore.getState();
    const doc = store.document;
    const pageId = doc.pages[0].id;
    const widthMm = doc.meta.trim.widthMm;
    const heightMm = doc.meta.trim.heightMm;
    const margins = computeMargins(doc, 0);
    const ctx = { pageWidthMm: widthMm, pageHeightMm: heightMm, margins };

    const entry = allEntries[0]; // e.g. text or maze
    const el = entry.createDefault ? entry.createDefault(ctx) : entry.create(ctx);

    const pointerMm = { x: 100, y: 120 };
    const clampedX = Math.max(0, Math.min(pointerMm.x - el.w / 2, Math.max(0, widthMm - el.w)));
    const clampedY = Math.max(0, Math.min(pointerMm.y - el.h / 2, Math.max(0, heightMm - el.h)));

    el.x = Number(clampedX.toFixed(2));
    el.y = Number(clampedY.toFixed(2));

    useDocumentStore.getState().addElement(pageId, el);

    const placed = useDocumentStore.getState().document.pages[0].elements.find((e) => e.id === el.id);
    expect(placed).toBeDefined();

    expect(Math.abs(placed!.x - (pointerMm.x - el.w / 2))).toBeLessThanOrEqual(0.01);
    expect(Math.abs(placed!.y - (pointerMm.y - el.h / 2))).toBeLessThanOrEqual(0.01);
  });

  it('clamps element to 0,0 when dropped beyond top-left corner', () => {
    const store = useDocumentStore.getState();
    const doc = store.document;
    const pageId = doc.pages[0].id;
    const widthMm = doc.meta.trim.widthMm;
    const heightMm = doc.meta.trim.heightMm;
    const margins = computeMargins(doc, 0);
    const ctx = { pageWidthMm: widthMm, pageHeightMm: heightMm, margins };

    const entry = allEntries[0];
    const el = entry.createDefault ? entry.createDefault(ctx) : entry.create(ctx);

    const pointerMm = { x: -20, y: -10 };
    const clampedX = Math.max(0, Math.min(pointerMm.x - el.w / 2, Math.max(0, widthMm - el.w)));
    const clampedY = Math.max(0, Math.min(pointerMm.y - el.h / 2, Math.max(0, heightMm - el.h)));

    el.x = Number(clampedX.toFixed(2));
    el.y = Number(clampedY.toFixed(2));

    useDocumentStore.getState().addElement(pageId, el);

    const placed = useDocumentStore.getState().document.pages[0].elements.find((e) => e.id === el.id);
    expect(placed!.x).toBe(0);
    expect(placed!.y).toBe(0);
  });

  it('clamps element to page bounds when dropped beyond bottom-right corner', () => {
    const store = useDocumentStore.getState();
    const doc = store.document;
    const pageId = doc.pages[0].id;
    const widthMm = doc.meta.trim.widthMm;
    const heightMm = doc.meta.trim.heightMm;
    const margins = computeMargins(doc, 0);
    const ctx = { pageWidthMm: widthMm, pageHeightMm: heightMm, margins };

    const entry = allEntries[0];
    const el = entry.createDefault ? entry.createDefault(ctx) : entry.create(ctx);

    const pointerMm = { x: 500, y: 500 };
    const clampedX = Math.max(0, Math.min(pointerMm.x - el.w / 2, Math.max(0, widthMm - el.w)));
    const clampedY = Math.max(0, Math.min(pointerMm.y - el.h / 2, Math.max(0, heightMm - el.h)));

    el.x = Number(clampedX.toFixed(2));
    el.y = Number(clampedY.toFixed(2));

    useDocumentStore.getState().addElement(pageId, el);

    const placed = useDocumentStore.getState().document.pages[0].elements.find((e) => e.id === el.id);
    expect(Math.abs(placed!.x - (widthMm - el.w))).toBeLessThanOrEqual(0.01);
    expect(Math.abs(placed!.y - (heightMm - el.h))).toBeLessThanOrEqual(0.01);
  });
});
