import { kdpData } from './kdp-data';

/**
 * Menghitung ketebalan/lebar punggung buku (spine width) dalam milimeter (mm).
 * Rumus:
 *   calculatedIn = pageCount * inPerPage
 *   spineIn = Math.max(minSpineIn, calculatedIn)
 *   spineWidthMm = spineIn * 25.4
 */
export function spineWidthMm(pageCount: number, paper: 'white' | 'cream' = 'white'): number {
  const inPerPage = paper === 'cream' ? kdpData.paper.cream : kdpData.paper.white;
  const calculatedIn = pageCount * inPerPage;
  const spineIn = Math.max(kdpData.minSpineIn, calculatedIn);
  return spineIn * 25.4;
}
