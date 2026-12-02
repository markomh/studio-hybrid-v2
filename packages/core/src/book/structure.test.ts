import { describe, it, expect } from 'vitest';
import { deriveSections, computeSpreads } from './structure';
import { createDocument } from '../schema/createDocument';
import type { Page } from '../schema';

describe('F4-9 structure.sections', () => {
  it('groups sequential roles into sections', () => {
    const pages: Page[] = [
      { id: '1', role: 'front_matter', elements: [] },
      { id: '2', role: 'body', elements: [] },
      { id: '3', role: 'body', elements: [] },
      { id: '4', role: 'solutions', elements: [] },
    ];
    const doc = createDocument('letter');
    doc.pages = pages;
    const sections = deriveSections(doc);
    expect(sections.length).toBe(3);
    expect(sections[0].role).toBe('front_matter');
    expect(sections[1].role).toBe('body');
    expect(sections[2].role).toBe('solutions');
    expect(sections[1].pages.length).toBe(2);
  });

  it('separates identical roles that are not sequential', () => {
    const pages: Page[] = [
      { id: '1', role: 'body', elements: [] },
      { id: '2', role: 'solutions', elements: [] },
      { id: '3', role: 'body', elements: [] },
    ];
    const doc = createDocument('letter');
    doc.pages = pages;
    const sections = deriveSections(doc);
    expect(sections.length).toBe(3);
    expect(sections[0].role).toBe('body');
    expect(sections[1].role).toBe('solutions');
    expect(sections[2].role).toBe('body');
  });

  it('returns empty for empty document', () => {
    const doc = createDocument('letter');
    doc.pages = [];
    const sections = deriveSections(doc);
    expect(sections.length).toBe(0);
  });
});

describe('F4-9 structure.spreads', () => {
  it('handles 1 page', () => {
    expect(computeSpreads(1)).toEqual([[0]]);
  });

  it('handles 6 pages', () => {
    expect(computeSpreads(6)).toEqual([[0], [1, 2], [3, 4], [5]]);
  });

  it('handles 7 pages', () => {
    expect(computeSpreads(7)).toEqual([[0], [1, 2], [3, 4], [5, 6]]);
  });
});
