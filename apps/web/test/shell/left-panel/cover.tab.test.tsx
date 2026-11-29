import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { CoverTab } from '../../../src/shell/left-panel/CoverTab';
import { createDocument, createDefaultCover } from '@studio-hybrid/core';

describe('F4-6 CoverTab Component', () => {
  it('renders "Buat sampul" button when cover is not created yet', () => {
    const doc = createDocument('6x9');
    const html = renderToString(<CoverTab document={doc} />);
    expect(html).toContain('data-testid="btn-create-cover"');
    expect(html).toContain('Buat Sampul');
  });

  it('renders cover details and "Sesuaikan sampul" button when cover is stale', () => {
    const doc = createDocument('6x9');
    const { cover } = createDefaultCover(doc);
    doc.cover = cover;
    for (let i = 0; i < 100; i++) {
      doc.pages.push({ id: `extra-${i}`, role: 'body', elements: [] });
    }

    const html = renderToString(<CoverTab document={doc} />);
    expect(html).toContain('data-testid="btn-adjust-cover"');
    expect(html).toContain('Sesuaikan Sampul');
  });
});
