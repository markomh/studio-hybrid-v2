// @vitest-environment jsdom
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { createDocument } from '@studio-hybrid/core';
import { StructureTab } from '../../../src/shell/left-panel/StructureTab';

describe('F5-1f structure tab', () => {
  it('renders real section counts and spread pairs', () => {
    const doc = createDocument('letter');
    doc.pages = [
      { id: '1', role: 'cover', elements: [] },
      { id: '2', role: 'front_matter', elements: [] },
      { id: '3', role: 'body', elements: [] },
      { id: '4', role: 'body', elements: [] },
      { id: '5', role: 'solutions', elements: [] },
      { id: '6', role: 'appendix', elements: [] },
    ];

    render(<StructureTab document={doc} onMovePageToRole={vi.fn()} onAddPage={vi.fn()} onSelectPage={vi.fn()} />);

    expect(screen.getByTestId('shell-structure-tab')).toBeTruthy();
    expect(screen.getByText(/Jumlah halaman: 2/)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Spread' }));
    expect(screen.getByTestId('structure-spreads-view')).toBeTruthy();
    expect(screen.getAllByText('1')).toHaveLength(1);
  });

  it('renders empty state without example text', () => {
    const doc = createDocument('letter');
    doc.pages = [];
    render(<StructureTab document={doc} onMovePageToRole={vi.fn()} onAddPage={vi.fn()} onSelectPage={vi.fn()} />);
    expect(screen.getByText('Belum ada halaman')).toBeTruthy();
  });
});
