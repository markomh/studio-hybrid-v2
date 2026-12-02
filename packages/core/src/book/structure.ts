import { Document, Page, PageRole, Numbering } from '../schema';
import { calculatePagination } from './pagination';

export interface Section {
  role: PageRole;
  name: string;
  pages: Page[];
  startIndex: number;
  range: [number, number];
  numbering?: Numbering;
  numberingStyle: string;
  labelRange: string;
}

const SECTION_NAMES: Record<PageRole, string> = {
  cover: 'Sampul',
  front_matter: 'Bagian Awal',
  body: 'Isi',
  solutions: 'Kunci Jawaban',
  appendix: 'Lampiran',
};

/**
 * Mengelompokkan halaman berurutan menurut peran menjadi bagian.
 */
export function deriveSections(doc: Document): Section[] {
  const sections: Section[] = [];
  if (doc.pages.length === 0) return sections;

  const pagination = calculatePagination(doc);
  let currentRole = doc.pages[0].role;
  let currentPages: Page[] = [doc.pages[0]];

  const pushSection = (role: PageRole, pages: Page[], startIndex: number) => {
    const endIndex = startIndex + pages.length - 1;
    const firstLabel = pagination[startIndex]?.label || '';
    const lastLabel = pagination[endIndex]?.label || '';
    const numbering = pages[0].numbering;
    const style = pagination[startIndex]?.style || numbering?.style || (role === 'front_matter' ? 'roman-lower' : role === 'cover' ? 'none' : 'arabic');
    sections.push({
      role,
      name: SECTION_NAMES[role],
      pages,
      startIndex,
      range: [startIndex + 1, endIndex + 1],
      numbering,
      numberingStyle: style,
      labelRange: firstLabel || lastLabel ? (firstLabel === lastLabel ? firstLabel : `${firstLabel}–${lastLabel}`) : 'Tanpa nomor',
    });
  };

  for (let i = 1; i < doc.pages.length; i++) {
    const page = doc.pages[i];
    if (page.role === currentRole) {
      currentPages.push(page);
    } else {
      pushSection(currentRole, currentPages, i - currentPages.length);
      currentRole = page.role;
      currentPages = [page];
    }
  }

  pushSection(currentRole, currentPages, doc.pages.length - currentPages.length);
  return sections;
}

export type Spread = [number] | [number, number];

/**
 * Menghitung pasangan halaman kiri-kanan.
 */
export function computeSpreads(pageCount: number): Spread[] {
  if (pageCount === 0) return [];
  const spreads: Spread[] = [[0]];
  for (let i = 1; i < pageCount; i += 2) {
    if (i + 1 < pageCount) {
      spreads.push([i, i + 1]);
    } else {
      spreads.push([i]);
    }
  }
  return spreads;
}
