import { describe, expect, it } from 'vitest';
import { deriveSections, computeSpreads, createDocument, type Document } from '../src';

describe('F5-1f structure export', () => {
  it('exports structure helpers and derives real section metadata', () => {
    const doc = createDocument('letter');
    doc.pages = [
      { id: 'cover', role: 'cover', elements: [] },
      { id: 'front', role: 'front_matter', elements: [] },
      { id: 'body', role: 'body', elements: [] },
      { id: 'solutions', role: 'solutions', elements: [] },
    ];

    const sections = deriveSections(doc);
    expect(sections).toHaveLength(4);
    expect(sections[0].name).toBeTruthy();
    expect(sections[0].range).toEqual([1, 1]);
    expect(sections[2].numberingStyle).toBe('arabic');
    expect(computeSpreads(6)).toEqual([[0], [1, 2], [3, 4], [5]]);
  });

  it('keeps sections derived rather than stored on document', () => {
    const doc: Document = createDocument('letter');
    expect(JSON.stringify(doc)).not.toContain('sections');
  });
});
