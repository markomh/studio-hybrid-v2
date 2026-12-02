// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createDocument, spineWidthMm, coverGeometry, gutterMm } from '@studio-hybrid/core';
import { KdpToolkitDialog } from '../../src/shell/kdp-toolkit-dialog/KdpToolkitDialog';

describe('F5-1g toolkit', () => {
  afterEach(cleanup);

  it('shows core geometry and gutter estimates for 100-page 6x9 white books', () => {
    const doc = createDocument('6x9');
    doc.pages = Array.from({ length: 100 }, (_, index) => ({ id: `p-${index}`, role: 'body' as const, elements: [] }));

    render(<KdpToolkitDialog open={true} onOpenChange={() => {}} document={doc} />);

    const geometry = coverGeometry(doc.meta, 100);
    expect(screen.getByTestId('kdp-spine-width')).toHaveTextContent(spineWidthMm(100, 'white').toFixed(2));
    expect(screen.getByTestId('kdp-cover-width')).toHaveTextContent(geometry.totalWidthMm.toFixed(2));
    expect(screen.getByTestId('kdp-cover-height')).toHaveTextContent(geometry.totalHeightMm.toFixed(2));
    expect(screen.getByTestId('kdp-gutter')).toHaveTextContent(gutterMm(100).toFixed(1));
  });

  it('labels costs and royalties as estimates and shows verification date', () => {
    const doc = createDocument('6x9');
    render(<KdpToolkitDialog open={true} onOpenChange={() => {}} document={doc} />);
    expect(screen.getByText(/Perkiraan/i)).toBeInTheDocument();
    expect(screen.getByTestId('kdp-verification-date')).toBeInTheDocument();
  });

  it('shows a range message instead of numbers outside the KDP page range', () => {
    const doc = createDocument('6x9');
    render(<KdpToolkitDialog open={true} onOpenChange={() => {}} document={doc} />);
    fireEvent.change(screen.getByTestId('kdp-page-count'), { target: { value: '10' } });
    expect(screen.getByTestId('kdp-page-range-message')).toBeInTheDocument();
  });

  it('has no hardcoded print-cost formula in the component', () => {
    // The component imports estimate functions and core geometry only.
    expect(KdpToolkitDialog.toString()).not.toMatch(/1\.00|0\.012|0\.60/);
  });
});
