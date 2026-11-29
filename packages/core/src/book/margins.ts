import { Document } from '../schema';
import { gutterMm } from './gutter';

export interface ComputedMargins {
  topMm: number;
  bottomMm: number;
  leftMm: number;
  rightMm: number;
}

/**
 * Menghitung margin untuk indeks halaman buku tertentu:
 * 1. Memperhitungkan pertukaran margin dalam (inside) dan luar (outside) antara recto dan verso.
 * 2. Menambahkan margin jilid gutterMm secara dinamis berdasarkan total halaman dokumen.
 */
export function margins(doc: Document, pageIndex: number): ComputedMargins {
  const pageNumber = pageIndex + 1;
  const isRecto = pageNumber % 2 === 1;
  const topMm = doc.meta.margins.topMm;
  const bottomMm = doc.meta.margins.bottomMm;

  let gutter = 0;
  try {
    gutter = gutterMm(doc.pages.length);
  } catch {
    // Jika jumlah halaman dokumen berada di luar batas KDP (misalnya dokumen contoh 1-2 halaman),
    // gutter default bernilai 0 agar tidak menggagalkan tata letak non-buku.
    gutter = 0;
  }

  const effectiveInsideMm = doc.meta.margins.insideMm + gutter;
  const outsideMm = doc.meta.margins.outsideMm;

  return {
    topMm,
    bottomMm,
    leftMm: isRecto ? effectiveInsideMm : outsideMm,
    rightMm: isRecto ? outsideMm : effectiveInsideMm,
  };
}

/**
 * Alias kompatibilitas ke belakang untuk modul yang mengimpor computeMargins.
 */
export const computeMargins = margins;
