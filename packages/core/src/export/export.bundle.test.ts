import { describe, it, expect } from 'vitest';
import { createBundle } from './bundler';
import { createDocument } from '../schema/createDocument';
import JSZip from 'jszip';

describe('F4-5 Export Bundle', () => {
  const doc = createDocument('letter');
  doc.meta.name = 'Bundle Test';
  const mockPdf = new Uint8Array([1, 2, 3]);

  it('should create a valid ZIP bundle with manifest', async () => {
    const bundleBytes = await createBundle(doc, {
      interiorPdf: mockPdf,
      preflightSummary: { errors: 0, warnings: 2 },
      appVersion: '0.1.0'
    });

    const zip = await JSZip.loadAsync(bundleBytes);
    
    expect(zip.file('interior.pdf')).toBeDefined();
    expect(zip.file('manifest.json')).toBeDefined();
    
    const manifestContent = await zip.file('manifest.json')?.async('string');
    const manifest = JSON.parse(manifestContent!);
    
    expect(manifest.name).toBe(doc.meta.name);
    expect(manifest.pageCount).toBe(doc.pages.length);
    expect(manifest.preflightSummary.warnings).toBe(2);
    expect(manifest.appVersion).toBe('0.1.0');
    expect(manifest.timestamp).toBeDefined();
  });

  it('should include cover.pdf if provided', async () => {
    const bundleBytes = await createBundle(doc, {
      interiorPdf: mockPdf,
      coverPdf: new Uint8Array([4, 5, 6]),
      preflightSummary: { errors: 0, warnings: 0 },
      appVersion: '0.1.0'
    });

    const zip = await JSZip.loadAsync(bundleBytes);
    expect(zip.file('cover.pdf')).toBeDefined();
  });
});
