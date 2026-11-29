import { describe, it, expect } from 'vitest';
import { calculatePagination } from '../src/book/pagination';
import { createDocument } from '../src/schema/createDocument';

describe('F4-1 book pagination rules', () => {
  it('correctly numbers 12 pages with 2 front_matter, 8 body, and 2 solutions (continuing sequence)', () => {
    const doc = createDocument('6x9');
    doc.pages = [];

    // 2 front_matter pages
    doc.pages.push(
      { id: 'fm-1', role: 'front_matter', elements: [] },
      { id: 'fm-2', role: 'front_matter', elements: [] }
    );

    // 8 body pages
    for (let i = 1; i <= 8; i++) {
      doc.pages.push({ id: `body-${i}`, role: 'body', elements: [] });
    }

    // 2 solutions pages
    doc.pages.push(
      { id: 'sol-1', role: 'solutions', elements: [] },
      { id: 'sol-2', role: 'solutions', elements: [] }
    );

    const pagination = calculatePagination(doc);

    expect(pagination.length).toBe(12);

    // Page 1 is recto, page 2 is verso alternating throughout
    expect(pagination[0].side).toBe('recto');
    expect(pagination[1].side).toBe('verso');
    expect(pagination[2].side).toBe('recto');
    expect(pagination[3].side).toBe('verso');

    // Expected labels: 'i', 'ii', '1' through '8', '9', '10'
    const labels = pagination.map((p) => p.label);
    expect(labels).toEqual([
      'i',
      'ii',
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '10',
    ]);

    // Solutions continues body numbering
    expect(pagination[10].label).toBe('9');
    expect(pagination[11].label).toBe('10');
  });

  it('respects suppressFirst by blanking the label of the first page of the section', () => {
    const doc = createDocument('6x9');
    doc.pages = [
      {
        id: 'fm-1',
        role: 'front_matter',
        elements: [],
        numbering: { style: 'roman-lower', suppressFirst: true },
      },
      {
        id: 'fm-2',
        role: 'front_matter',
        elements: [],
      },
      {
        id: 'body-1',
        role: 'body',
        elements: [],
        numbering: { style: 'arabic', suppressFirst: true },
      },
      {
        id: 'body-2',
        role: 'body',
        elements: [],
      },
    ];

    const pagination = calculatePagination(doc);

    // First page of front_matter suppressed -> empty string
    expect(pagination[0].label).toBe('');
    // Second page of front_matter -> 'ii'
    expect(pagination[1].label).toBe('ii');

    // First page of body suppressed -> empty string
    expect(pagination[2].label).toBe('');
    // Second page of body -> '2'
    expect(pagination[3].label).toBe('2');
  });

  it('suppresses label for cover pages', () => {
    const doc = createDocument('6x9');
    doc.pages = [
      { id: 'cov-1', role: 'cover', elements: [] },
      { id: 'body-1', role: 'body', elements: [] },
    ];

    const pagination = calculatePagination(doc);
    expect(pagination[0].label).toBe('');
    expect(pagination[0].style).toBe('none');
    expect(pagination[1].label).toBe('1');
  });

  it('respects custom numbering.start value on body section', () => {
    const doc = createDocument('6x9');
    doc.pages = [
      {
        id: 'body-1',
        role: 'body',
        elements: [],
        numbering: { style: 'arabic', start: 5 },
      },
      { id: 'body-2', role: 'body', elements: [] },
      { id: 'sol-1', role: 'solutions', elements: [] },
    ];

    const pagination = calculatePagination(doc);
    expect(pagination[0].label).toBe('5');
    expect(pagination[1].label).toBe('6');
    expect(pagination[2].label).toBe('7'); // continues from 6
  });
});
