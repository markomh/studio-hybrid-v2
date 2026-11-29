/** @vitest-environment jsdom */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ExportDialog } from './ExportDialog';
import { useDocumentStore } from '../../store/documentStore';
import React from 'react';

// Mock the store
vi.mock('../../store/documentStore', () => ({
  useDocumentStore: vi.fn(),
}));

describe('F4-5 Export Gate', () => {
  const mockDoc = {
    meta: { name: 'Test', trim: { widthMm: 210, heightMm: 297 } },
    pages: [],
  };

  const setupMockStore = (errors: number, warnings: number) => {
    const issues = errors > 0 ? [{ code: 'test_error', severity: 'error' as const }] : [];
    const state = {
      document: mockDoc,
      ui: {
        preflight: {
          isChecking: false,
          lastCheckedDocHash: 'hash',
          result: {
            summary: { errors, warnings },
            issues,
            checkedAt: 1730000000000,
          },
        },
      },
    };

    (useDocumentStore as unknown as { mockImplementation: (fn: (selector: (state: unknown) => unknown) => unknown) => void }).mockImplementation((selector: (state: unknown) => unknown) => {
      return typeof selector === 'function' ? selector(state) : state;
    });
  };

  it('should enable export button when there are no errors', () => {
    setupMockStore(0, 0);

    render(<ExportDialog open={true} onOpenChange={() => {}} />);
    
    const exportBtn = screen.getByRole('button', { name: /Mulai Ekspor/i }) as HTMLButtonElement;
    expect(exportBtn.disabled).toBe(false);
    expect(screen.queryByTestId('checkbox-export-anyway')).toBeNull();
  });

  it('should disable export button and show "Export Anyway" when there are errors', () => {
    setupMockStore(1, 0);

    render(<ExportDialog open={true} onOpenChange={() => {}} />);
    
    const exportBtn = screen.getByRole('button', { name: /Mulai Ekspor/i }) as HTMLButtonElement;
    expect(exportBtn.disabled).toBe(true);
    
    const checkbox = screen.getByTestId('checkbox-export-anyway');
    expect(checkbox).toBeTruthy();
    
    // Check the checkbox to enable export
    fireEvent.click(checkbox);
    expect(exportBtn.disabled).toBe(false);
  });

  it('should enable export button when there are only warnings', () => {
    setupMockStore(0, 2);

    render(<ExportDialog open={true} onOpenChange={() => {}} />);
    
    const exportBtn = screen.getByRole('button', { name: /Mulai Ekspor/i }) as HTMLButtonElement;
    expect(exportBtn.disabled).toBe(false);
  });
});
