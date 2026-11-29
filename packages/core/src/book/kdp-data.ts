/**
 * Data spesifikasi Amazon KDP untuk interior dan sampul buku cetak.
 * Nilai yang belum diverifikasi secara independen terhadap KDP Print Guidelines terbaru
 * ditandai dengan komentar UNVERIFIED.
 */

export interface KdpGutterBracket {
  fromPages: number;
  toPages: number;
  gutterMm: number;
}

export interface KdpBarcodeZone {
  widthMm: number;
  heightMm: number;
  fromRightMm: number;
  fromBottomMm: number;
}

export interface KdpData {
  source: string;
  verifiedOn: string;
  paper: {
    white: number;
    cream: number;
  };
  minSpineIn: number;
  gutterTable: KdpGutterBracket[];
  minPages: number;
  maxPages: number;
  spineTextMinPages: number;
  bleedMm: number;
  barcodeZone: KdpBarcodeZone;
  coverSafeMm: number;
}

export const kdpData: KdpData = {
  source: 'Amazon KDP Paperback Specifications 2024 / Studio Hybrid V1',
  verifiedOn: '2026-10-28',
  paper: {
    white: 0.002252, /* UNVERIFIED */
    cream: 0.0025, /* UNVERIFIED */
  },
  minSpineIn: 0.06, /* UNVERIFIED */
  gutterTable: [
    { fromPages: 24, toPages: 150, gutterMm: 9.5 }, /* UNVERIFIED */
    { fromPages: 151, toPages: 300, gutterMm: 12.7 }, /* UNVERIFIED */
    { fromPages: 301, toPages: 500, gutterMm: 15.9 }, /* UNVERIFIED */
    { fromPages: 501, toPages: 700, gutterMm: 19.1 }, /* UNVERIFIED */
    { fromPages: 701, toPages: 828, gutterMm: 22.2 }, /* UNVERIFIED */
  ],
  minPages: 24,
  maxPages: 828,
  spineTextMinPages: 79, /* UNVERIFIED */
  bleedMm: 3.175, /* UNVERIFIED */
  barcodeZone: {
    widthMm: 50.8,
    heightMm: 30.48,
    fromRightMm: 6.4,
    fromBottomMm: 6.4,
  },
  coverSafeMm: 3.175, /* UNVERIFIED */
};
