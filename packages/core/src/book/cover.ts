import { Document, DocumentMeta, Cover, TextElement } from '../schema';
import { kdpData } from './kdp-data';
import { spineWidthMm } from './spine';

export interface BarcodeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CoverGeometry {
  trimWidthMm: number;
  trimHeightMm: number;
  spineWidthMm: number;
  wrapTrimWidthMm: number;
  totalWidthMm: number;
  totalHeightMm: number;
  backX: number;
  spineX: number;
  frontX: number;
  barcodeRect: BarcodeRect;
}

/**
 * Menghitung geometri sampul wrap-around buku Amazon KDP.
 * Koordinat sampul:
 * - Titik asal (0, 0) berada di pojok kiri-atas area trim sampul (bleed bernilai negatif).
 * - Panel belakang (back cover): [0, trimWidthMm]
 * - Punggung (spine): [trimWidthMm, trimWidthMm + spineWidthMm]
 * - Panel depan (front cover): [trimWidthMm + spineWidthMm, 2 * trimWidthMm + spineWidthMm]
 * - Barcode berada di panel belakang bagian kanan-bawah di dalam batas trim.
 */
export function coverGeometry(
  meta: Pick<DocumentMeta, 'trim' | 'paper'>,
  pageCount: number
): CoverGeometry {
  const trimWidthMm = meta.trim.widthMm;
  const trimHeightMm = meta.trim.heightMm;
  const paper = meta.paper === 'cream' ? 'cream' : 'white';
  const spineW = spineWidthMm(pageCount, paper);

  const wrapTrimWidthMm = 2 * trimWidthMm + spineW;
  const totalWidthMm = wrapTrimWidthMm + 2 * kdpData.bleedMm;
  const totalHeightMm = trimHeightMm + 2 * kdpData.bleedMm;

  const backX = 0;
  const spineX = trimWidthMm;
  const frontX = trimWidthMm + spineW;

  const barcodeZone = kdpData.barcodeZone;
  const barcodeRect: BarcodeRect = {
    x: trimWidthMm - barcodeZone.fromRightMm - barcodeZone.widthMm,
    y: trimHeightMm - barcodeZone.fromBottomMm - barcodeZone.heightMm,
    w: barcodeZone.widthMm,
    h: barcodeZone.heightMm,
  };

  return {
    trimWidthMm,
    trimHeightMm,
    spineWidthMm: spineW,
    wrapTrimWidthMm,
    totalWidthMm,
    totalHeightMm,
    backX,
    spineX,
    frontX,
    barcodeRect,
  };
}

/**
 * Membuat template sampul default (belakang, punggung, depan).
 * Menaruh judul di panel depan, teks punggung (diputar 90°) bila halaman >= spineTextMinPages (79),
 * dan teks placeholder di panel belakang.
 */
export function createDefaultCover(doc: Document): { cover: Cover; warning?: string } {
  const geom = coverGeometry(doc.meta, doc.pages.length);
  const elements: TextElement[] = [];
  const frontTitle = doc.meta.name || 'Judul Buku';

  // 1. Front cover title
  const frontW = Math.min(120, geom.trimWidthMm - 30);
  const frontH = 30;
  const frontX = Number((geom.frontX + (geom.trimWidthMm - frontW) / 2).toFixed(2));
  const frontY = 40;

  elements.push({
    id: 'cover-front-title',
    type: 'text',
    x: frontX,
    y: frontY,
    w: frontW,
    h: frontH,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    text: frontTitle,
    fontFamily: 'sans',
    fontSizePt: 24,
    lineHeight: 1.2,
    letterSpacingPt: 0,
    bold: true,
    italic: false,
    underline: false,
    caps: false,
    align: 'center',
    color: '#000000',
  });

  // 2. Back cover synopsis
  const backW = Math.min(110, geom.trimWidthMm - 30);
  const backH = 40;
  const backX = Number((geom.backX + (geom.trimWidthMm - backW) / 2).toFixed(2));
  const backY = 40;

  elements.push({
    id: 'cover-back-desc',
    type: 'text',
    x: backX,
    y: backY,
    w: backW,
    h: backH,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    text: 'Buku aktivitas dan puzzle siap cetak dengan tata letak profesional.',
    fontFamily: 'sans',
    fontSizePt: 12,
    lineHeight: 1.3,
    letterSpacingPt: 0,
    bold: false,
    italic: false,
    underline: false,
    caps: false,
    align: 'left',
    color: '#333333',
  });

  // 3. Spine text if page count meets minimum threshold (79 pages)
  let warning: string | undefined;
  if (doc.pages.length < kdpData.spineTextMinPages) {
    warning = `Buku memiliki kurang dari ${kdpData.spineTextMinPages} halaman sehingga tidak memenuhi syarat teks punggung Amazon KDP.`;
  } else {
    const spineW = Math.max(2, Number((geom.spineWidthMm * 0.75).toFixed(2)));
    const spineH = Math.min(120, geom.trimHeightMm - 60);
    const spineX = Number((geom.spineX + (geom.spineWidthMm - spineW) / 2).toFixed(2));
    const spineY = Number(((geom.trimHeightMm - spineH) / 2).toFixed(2));

    elements.push({
      id: 'cover-spine-title',
      type: 'text',
      x: spineX,
      y: spineY,
      w: spineW,
      h: spineH,
      rotation: 90,
      opacity: 1,
      locked: false,
      hidden: false,
      text: frontTitle,
      fontFamily: 'sans',
      fontSizePt: Math.min(12, Math.max(7, Math.floor(geom.spineWidthMm * 1.5))),
      lineHeight: 1.2,
      letterSpacingPt: 0,
      bold: true,
      italic: false,
      underline: false,
      caps: false,
      align: 'center',
      color: '#000000',
    });
  }

  const cover: Cover = {
    page: {
      id: 'cover-page',
      role: 'cover',
      elements,
    },
    spineMm: geom.spineWidthMm,
  };

  return { cover, warning };
}

/**
 * Menyesuaikan elemen sampul jika lebar punggung berubah (F4-6).
 * Menggeser elemen yang pusatnya di panel depan sebesar selisih lebar punggung.
 * Idempoten: bila dipanggil berulang dengan selisih 0, dokumen tidak bermutasi.
 */
export function adjustCoverForSpine(doc: Document): Document {
  if (!doc.cover) return doc;

  const paper = doc.meta.paper === 'cream' ? 'cream' : 'white';
  const newSpine = spineWidthMm(doc.pages.length, paper);
  const oldSpine = doc.cover.spineMm;
  const delta = newSpine - oldSpine;

  if (Math.abs(delta) < 0.0001) {
    return doc;
  }

  const trimW = doc.meta.trim.widthMm;
  const oldFrontThreshold = trimW + oldSpine;

  const nextCoverElements = doc.cover.page.elements.map((el) => {
    const cloned = JSON.parse(JSON.stringify(el));
    const centerX = cloned.x + cloned.w / 2;

    // Front panel element: shift by delta
    if (centerX >= oldFrontThreshold) {
      cloned.x = Number((cloned.x + delta).toFixed(4));
    } else if (centerX >= trimW && centerX < oldFrontThreshold) {
      // Spine element: re-center in new spine
      const oldSpineCenter = trimW + oldSpine / 2;
      const offsetFromCenter = centerX - oldSpineCenter;
      const newSpineCenter = trimW + newSpine / 2;
      cloned.x = Number((newSpineCenter + offsetFromCenter - cloned.w / 2).toFixed(4));
    }
    // Back panel element: centerX < trimW, stays untouched

    return cloned;
  });

  return {
    ...doc,
    cover: {
      ...doc.cover,
      spineMm: newSpine,
      page: {
        ...doc.cover.page,
        elements: nextCoverElements,
      },
    },
  };
}
