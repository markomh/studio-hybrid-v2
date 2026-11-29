import { Document, Page, PageRole, Numbering } from '../schema';

export interface Section {
  role: PageRole;
  pages: Page[];
  startIndex: number;
  numbering?: Numbering;
}

/**
 * Mengelompokkan halaman berurutan menurut peran menjadi bagian.
 */
export function deriveSections(doc: Document): Section[] {
  const sections: Section[] = [];
  if (doc.pages.length === 0) return sections;

  let currentRole = doc.pages[0].role;
  let currentPages: Page[] = [doc.pages[0]];

  for (let i = 1; i < doc.pages.length; i++) {
    const page = doc.pages[i];
    if (page.role === currentRole) {
      currentPages.push(page);
    } else {
      sections.push({
        role: currentRole,
        pages: currentPages,
        startIndex: i - currentPages.length,
      });
      currentRole = page.role;
      currentPages = [page];
    }
  }

  sections.push({
    role: currentRole,
    pages: currentPages,
    startIndex: doc.pages.length - currentPages.length,
  });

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
