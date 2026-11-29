import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToString } from 'react-dom/server';
import { Footer } from '../../src/shell/Footer';
import { useDocumentStore } from '../../src/store/documentStore';
import { createDocument, TextElement, hashDocument } from '@studio-hybrid/core';
import { getPreflightDisplayInfo, PreflightDisplayInfo } from '../../src/shell/preflight/preflightHelper';

function createClean24Doc() {
  const doc = createDocument('6x9');
  doc.meta.bleedMm = 3.175;
  doc.pages = [];

  for (let i = 1; i <= 24; i++) {
    const textEl: TextElement = {
      id: `text-${i}`,
      type: 'text',
      x: 30,
      y: 30,
      w: 80,
      h: 20,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      text: `Halaman ${i} Teks Kustom Resmi`,
      fontFamily: 'sans',
      fontSizePt: 12,
      lineHeight: 1.2,
      letterSpacingPt: 0,
      bold: false,
      italic: false,
      underline: false,
      caps: false,
      align: 'left',
      color: '#000000',
    };

    doc.pages.push({
      id: `p-${i}`,
      role: i === 1 ? 'cover' : 'body',
      elements: [textEl],
    });
  }

  return doc;
}

describe('F4-4 preflight status rendering in footer and store state', () => {
  beforeEach(() => {
    const cleanDoc = createClean24Doc();
    useDocumentStore.getState().setDocument(cleanDoc);
  });

  it('renders "Belum diperiksa" initially when preflight has not run', () => {
    const html = renderToString(
      <Footer
        currentPageIndex={0}
        totalPages={24}
        zoom={1}
        showGuides={true}
        isMonochrome={false}
        onPageChange={() => {}}
        onZoomChange={() => {}}
        onToggleGuides={() => {}}
        onToggleMonochrome={() => {}}
        onFitView={() => {}}
      />
    );

    expect(html).toContain('data-testid="footer-preflight-status"');
    expect(html).toContain('Belum diperiksa');
  });

  it('renders "Memeriksa…" when isChecking is true', () => {
    const checkingInfo: PreflightDisplayInfo = {
      status: 'checking',
      text: 'Memeriksa…',
      errors: 0,
      warnings: 0,
    };

    const html = renderToString(
      <Footer
        currentPageIndex={0}
        totalPages={24}
        zoom={1}
        showGuides={true}
        isMonochrome={false}
        onPageChange={() => {}}
        onZoomChange={() => {}}
        onToggleGuides={() => {}}
        onToggleMonochrome={() => {}}
        onFitView={() => {}}
        preflightDisplay={checkingInfo}
      />
    );

    expect(html).toContain('Memeriksa…');
  });

  it('renders "N galat, M peringatan" when issues exist', () => {
    const issuesInfo: PreflightDisplayInfo = {
      status: 'issues',
      text: '2 galat, 3 peringatan',
      errors: 2,
      warnings: 3,
    };

    const html = renderToString(
      <Footer
        currentPageIndex={0}
        totalPages={24}
        zoom={1}
        showGuides={true}
        isMonochrome={false}
        onPageChange={() => {}}
        onZoomChange={() => {}}
        onToggleGuides={() => {}}
        onToggleMonochrome={() => {}}
        onFitView={() => {}}
        preflightDisplay={issuesInfo}
      />
    );

    expect(html).toContain('2 galat, 3 peringatan');
  });

  it('renders "Siap cetak (diperiksa HH:mm)" only when errors = 0 and docHash matches current document', () => {
    const doc = createClean24Doc();
    useDocumentStore.getState().setDocument(doc);

    // Run real preflight on the clean document
    const result = useDocumentStore.getState().runPreflight();
    expect(result.summary.errors).toBe(0);
    expect(result.docHash).toBe(hashDocument(doc));

    const html = renderToString(
      <Footer
        currentPageIndex={0}
        totalPages={24}
        zoom={1}
        showGuides={true}
        isMonochrome={false}
        onPageChange={() => {}}
        onZoomChange={() => {}}
        onToggleGuides={() => {}}
        onToggleMonochrome={() => {}}
        onFitView={() => {}}
      />
    );

    expect(html).toMatch(/Siap cetak \(diperiksa \d{2}:\d{2}\)/);
  });

  it('never displays "Siap cetak" if errors > 0, even if docHash matches', () => {
    const doc = createClean24Doc();
    (doc.pages[0].elements[0] as TextElement).text = 'Judul Halaman'; // placeholder trigger
    useDocumentStore.getState().setDocument(doc);

    const result = useDocumentStore.getState().runPreflight();
    expect(result.summary.errors).toBeGreaterThan(0);

    const displayInfo = getPreflightDisplayInfo(useDocumentStore.getState().ui.preflight, doc);
    expect(displayInfo.text).not.toContain('Siap cetak');
    expect(displayInfo.text).toContain('galat');

    const html = renderToString(
      <Footer
        currentPageIndex={0}
        totalPages={24}
        zoom={1}
        showGuides={true}
        isMonochrome={false}
        onPageChange={() => {}}
        onZoomChange={() => {}}
        onToggleGuides={() => {}}
        onToggleMonochrome={() => {}}
        onFitView={() => {}}
      />
    );

    expect(html).not.toContain('Siap cetak');
    expect(html).toContain('galat');
  });

  it('after document changes by one element, status changes to "Perlu diperiksa ulang" until rerun', () => {
    const doc = createClean24Doc();
    useDocumentStore.getState().setDocument(doc);

    // Initial check -> ready
    useDocumentStore.getState().runPreflight();
    expect(useDocumentStore.getState().ui.preflight.status).toBe('ready');

    // Modify one element position
    useDocumentStore.getState().updateElement('p-2', 'text-2', { x: 35 });

    // Status immediately changes to 'stale'
    expect(useDocumentStore.getState().ui.preflight.status).toBe('stale');

    // Footer displays "Perlu diperiksa ulang"
    const html = renderToString(
      <Footer
        currentPageIndex={0}
        totalPages={24}
        zoom={1}
        showGuides={true}
        isMonochrome={false}
        onPageChange={() => {}}
        onZoomChange={() => {}}
        onToggleGuides={() => {}}
        onToggleMonochrome={() => {}}
        onFitView={() => {}}
      />
    );
    expect(html).toContain('Perlu diperiksa ulang');

    // After rerun, status transitions back to ready
    useDocumentStore.getState().runPreflight();
    expect(useDocumentStore.getState().ui.preflight.status).toBe('ready');

    const htmlAfter = renderToString(
      <Footer
        currentPageIndex={0}
        totalPages={24}
        zoom={1}
        showGuides={true}
        isMonochrome={false}
        onPageChange={() => {}}
        onZoomChange={() => {}}
        onToggleGuides={() => {}}
        onToggleMonochrome={() => {}}
        onFitView={() => {}}
      />
    );
    expect(htmlAfter).toMatch(/Siap cetak \(diperiksa \d{2}:\d{2}\)/);
  });
});
