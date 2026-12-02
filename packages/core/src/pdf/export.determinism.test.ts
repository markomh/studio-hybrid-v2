import { describe, it, expect } from 'vitest';
import { renderPdf } from './index';
import { createDocument } from '../schema/createDocument';

describe('F4-5 Export Determinism', () => {
  const doc = createDocument('letter');
  doc.meta.name = 'Deterministic Book';
  doc.pages = [
    { 
      id: 'p1', 
      role: 'body', 
      elements: [{ 
        id: 't1', 
        type: 'text', 
        x: 10, 
        y: 10, 
        w: 50, 
        h: 10, 
        text: 'Hello', 
        fontFamily: 'sans', 
        fontSizePt: 12,
        lineHeight: 1.2,
        letterSpacingPt: 0,
        color: '#000000',
        align: 'left',
        opacity: 1,
        rotation: 0,
        locked: false,
        hidden: false,
        bold: false,
        italic: false,
        underline: false,
        caps: false,
      }]
    },
  ];

  it('should produce identical bytes when date is frozen', async () => {
    const frozenDate = new Date('2024-01-01T00:00:00Z');
    
    const bytes1 = await renderPdf(doc, { freezeDate: frozenDate });
    const bytes2 = await renderPdf(doc, { freezeDate: frozenDate });

    expect(bytes1).toEqual(bytes2);
    
    // Sanity check: without frozen date they might be different (due to creation date)
    // but pdf-lib might default to something. Let's just verify the frozen one works.
  });
});
