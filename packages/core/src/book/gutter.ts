import { kdpData } from './kdp-data';

export class KdpPageCountOutOfRangeError extends Error {
  readonly pageCount: number;
  readonly minPages: number;
  readonly maxPages: number;

  constructor(pageCount: number, minPages: number, maxPages: number) {
    super(`Jumlah halaman (${pageCount}) di luar rentang resmi Amazon KDP [${minPages}, ${maxPages}].`);
    this.name = 'KdpPageCountOutOfRangeError';
    this.pageCount = pageCount;
    this.minPages = minPages;
    this.maxPages = maxPages;
  }
}

/**
 * Menghitung margin gutter (jarak jilid dalam) berdasarkan jumlah halaman buku.
 * Melempar KdpPageCountOutOfRangeError jika pageCount di luar rentang [minPages, maxPages].
 */
export function gutterMm(pageCount: number): number {
  if (pageCount < kdpData.minPages || pageCount > kdpData.maxPages) {
    throw new KdpPageCountOutOfRangeError(pageCount, kdpData.minPages, kdpData.maxPages);
  }

  for (const bracket of kdpData.gutterTable) {
    if (pageCount >= bracket.fromPages && pageCount <= bracket.toPages) {
      return bracket.gutterMm;
    }
  }

  throw new KdpPageCountOutOfRangeError(pageCount, kdpData.minPages, kdpData.maxPages);
}
