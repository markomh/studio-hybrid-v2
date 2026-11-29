import { describe, it, expect } from 'vitest';
import { renderPdf, verifyPdf } from './index';
import { createDocument } from '../schema/createDocument';
import { PDFDocument, StandardFonts } from 'pdf-lib';

describe('F4-5 PDF Verification', () => {
  const doc = createDocument('letter');
  doc.meta.name = 'Test Book';
  doc.pages = [
    { id: 'p1', role: 'body', elements: [] },
    { id: 'p2', role: 'body', elements: [] },
  ];

  it('should pass for correctly rendered PDF', async () => {
    const bytes = await renderPdf(doc);
    const result = await verifyPdf(bytes, doc);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should fail if page count is different', async () => {
    const bytes = await renderPdf(doc);
    const alteredDoc = { ...doc, pages: [...doc.pages, { id: 'p3', role: 'body' as const, elements: [] }] };
    const result = await verifyPdf(bytes, alteredDoc);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('page_count_mismatch');
  });

  it('should fail if page size is wrong', async () => {
    // Create a PDF with wrong size manually
    const pdfDoc = await PDFDocument.create();
    pdfDoc.addPage([100, 100]); // random size
    const bytes = await pdfDoc.save();
    
    const result = await verifyPdf(bytes, doc);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('page_size_mismatch');
  });

  it('should fail if font is not embedded', async () => {
    // Standard fonts like Helvetica are NOT embedded by default in pdf-lib (unless explicitly embedded)
    // Our renderer explicitly embeds them as subset if buffer exists, OR as standard font (not embedded).
    // Let's create a PDF using standard font without embedding.
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]);
    const font = await pdfDoc.embedStandardFont(StandardFonts.Helvetica);
    page.drawText('Not embedded', { font, size: 12 });
    const bytes = await pdfDoc.save();

    const result = await verifyPdf(bytes, doc);
    expect(result.errors).toContain('font_not_embedded');
  });
});
