import { Document } from '../schema';

export function toRoman(num: number, upper = false): string {
  if (num <= 0) return '';
  const val = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
  const syms = ['M', 'CM', 'D', 'CD', 'C', 'XC', 'L', 'XL', 'X', 'IX', 'V', 'IV', 'I'];
  let result = '';
  let n = num;
  for (let i = 0; i < val.length; i++) {
    while (n >= val[i]) {
      result += syms[i];
      n -= val[i];
    }
  }
  return upper ? result : result.toLowerCase();
}

export interface PagePaginationEntry {
  index: number;
  side: 'recto' | 'verso';
  label: string;
  style: string;
}

export interface PagePaginationInfo {
  pageId: string;
  pageIndex: number;
  displayNumber: string | null;
  role: string;
}

/**
 * Menghitung penomoran halaman buku berdasarkan peran dan posisi fisik lembar cetak.
 * - Halaman pertama (indeks 0) selalu recto (halaman kanan pembuka buku).
 * - front_matter: romawi kecil (i, ii, iii) secara default.
 * - body: arab (1, 2, 3) secara default, mulai dari 1 atau numbering.start.
 * - solutions: arab yang melanjutkan nomor urut body secara kontinu.
 * - appendix: arab yang melanjutkan nomor urut body secara kontinu.
 * - suppressFirst: mengosongkan label halaman pertama pada bagian terkait.
 */
export function calculatePagination(doc: Document): PagePaginationEntry[] {
  let frontMatterCounter = 1;
  let bodyCounter = 1;
  const seenRoles = new Set<string>();

  return doc.pages.map((page, index) => {
    const side: 'recto' | 'verso' = index % 2 === 0 ? 'recto' : 'verso';
    const isFirstOfRole = !seenRoles.has(page.role);
    seenRoles.add(page.role);

    const numbering = page.numbering;
    const isSuppressed = Boolean(numbering?.suppressFirst && isFirstOfRole);

    if (numbering?.style === 'none' || page.role === 'cover') {
      return {
        index,
        side,
        label: '',
        style: 'none',
      };
    }

    if (page.role === 'front_matter') {
      const style = numbering?.style || 'roman-lower';
      const num = numbering?.start ? numbering.start + (frontMatterCounter - 1) : frontMatterCounter;
      frontMatterCounter++;

      if (isSuppressed) {
        return { index, side, label: '', style };
      }

      const label = style === 'roman-upper' ? toRoman(num, true) : toRoman(num, false);
      return { index, side, label, style };
    }

    // body, solutions, appendix
    const style = numbering?.style || 'arabic';
    let num: number;

    if (page.role === 'body') {
      if (numbering?.start && isFirstOfRole) {
        bodyCounter = numbering.start;
      }
      num = bodyCounter;
      bodyCounter++;
    } else {
      // solutions & appendix continue body counter sequence
      num = bodyCounter;
      bodyCounter++;
    }

    if (isSuppressed) {
      return { index, side, label: '', style };
    }

    let label: string;
    if (style === 'roman-lower') {
      label = toRoman(num, false);
    } else if (style === 'roman-upper') {
      label = toRoman(num, true);
    } else {
      label = String(num);
    }

    return { index, side, label, style };
  });
}

/**
 * Adapter kompatibilitas untuk modul yang mengonsumsi PagePaginationInfo dengan ID halaman.
 */
export function computeDocumentPagination(doc: Document): PagePaginationInfo[] {
  const pagination = calculatePagination(doc);
  return doc.pages.map((page, index) => {
    const entry = pagination[index];
    return {
      pageId: page.id,
      pageIndex: index,
      displayNumber: entry.label || null,
      role: page.role,
    };
  });
}
