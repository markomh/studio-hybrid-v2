import { describe, it, expect, vi } from 'vitest';
import { renderPdf } from './index';
import { createDocument } from '../schema/createDocument';

describe('F4-5 Export Progress & Abort', () => {
  const doc = createDocument('letter');
  doc.meta.name = 'Progress Test';
  doc.pages = Array.from({ length: 5 }).map((_, i) => ({
    id: `p${i}`,
    role: 'body',
    elements: []
  }));

  it('should report progress monotonically', async () => {
    const progressValues: number[] = [];
    const onProgress = vi.fn((p) => progressValues.push(p));

    await renderPdf(doc, { onProgress });

    expect(onProgress).toHaveBeenCalled();
    expect(progressValues[0]).toBeGreaterThan(0);
    expect(progressValues[progressValues.length - 1]).toBe(1);
    
    // Check monotonicity
    for (let i = 1; i < progressValues.length; i++) {
      expect(progressValues[i]).toBeGreaterThanOrEqual(progressValues[i - 1]);
    }
  });

  it('should abort when signal is triggered', async () => {
    const controller = new AbortController();
    
    // Trigger abort after first page
    const onProgress = (p: number) => {
      if (p >= 0.2) {
        controller.abort();
      }
    };

    await expect(renderPdf(doc, { onProgress, signal: controller.signal }))
      .rejects.toThrow('Export aborted');
  });
});
