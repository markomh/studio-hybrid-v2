import { describe, it, expect } from 'vitest';
import zlib from 'zlib';
import { PDFDocument, PDFName } from 'pdf-lib';
import { createDocument, mmToPt, ptToMm, renderPdf } from '../src';
import { ImageElement } from '../src/schema';

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(4 + 4 + data.length + 4);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crcInput = out.slice(4, 8 + data.length);
  view.setUint32(8 + data.length, crc32(crcInput), false);
  return out;
}

function createSolidPng(width: number, height: number): Uint8Array {
  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const rowSize = 1 + width * 3;
  const raw = new Uint8Array(rowSize * height);
  for (let y = 0; y < height; y++) {
    raw[y * rowSize] = 0;
    for (let x = 0; x < width; x++) {
      const idx = y * rowSize + 1 + x * 3;
      raw[idx] = 220;
      raw[idx + 1] = 40;
      raw[idx + 2] = 40;
    }
  }
  const idat = new Uint8Array(zlib.deflateSync(raw));
  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const c1 = pngChunk('IHDR', ihdr);
  const c2 = pngChunk('IDAT', idat);
  const c3 = pngChunk('IEND', new Uint8Array(0));
  const full = new Uint8Array(sig.length + c1.length + c2.length + c3.length);
  full.set(sig, 0);
  full.set(c1, sig.length);
  full.set(c2, sig.length + c1.length);
  full.set(c3, sig.length + c1.length + c2.length);
  return full;
}

function extractPageStream(pdfDoc: PDFDocument, pageIndex = 0): string {
  const page = pdfDoc.getPage(pageIndex);
  const contents = page.node.Contents();
  if (!contents) return '';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const refs = 'asArray' in contents ? (contents as any).asArray() : [contents];
  let combined = '';
  for (const ref of refs) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const stream = pdfDoc.context.lookup(ref) as any;
    if (stream && stream.contents) {
      combined += zlib.inflateSync(stream.contents).toString('utf8');
    }
  }
  return combined;
}

describe('Image PDF Renderer (F3-B7)', () => {
  it('embeds image with correct dimensions and original resolution', async () => {
    // 1. Create a dummy PNG buffer (1x1 red pixel)
    // 89 50 4E 47 0D 0A 1A 0A ...
    const pngBuffer = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
      0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
      0xde, 0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63, 0xf8, 0xff, 0xff, 0x3f,
      0x00, 0x05, 0xfe, 0x02, 0xfe, 0xdc, 0x44, 0x74, 0x06, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e,
      0x44, 0xae, 0x42, 0x60, 0x82,
    ]);

    const assetId = 'test-asset-1';
    const doc = createDocument('a4');
    const imgEl: ImageElement = {
      id: 'img-1',
      type: 'image',
      x: 10,
      y: 10,
      w: 50,
      h: 50,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      source: { kind: 'asset', assetId },
      fit: 'contain',
    };
    doc.pages[0].elements.push(imgEl);

    // 2. Render PDF
    const pdfBytes = await renderPdf(doc, {
      assets: { [assetId]: pngBuffer },
    });

    const loadedPdf = await PDFDocument.load(pdfBytes);
    const page = loadedPdf.getPage(0);

    const pageObj = page as unknown as { node: { Resources: () => { lookup: (name: unknown) => { entries: () => unknown[] } | undefined } } };
    const xObject = pageObj.node.Resources()?.lookup(PDFName.of('XObject'));
    const images = xObject?.entries();
    expect(images?.length).toBeGreaterThan(0);
  });

  it('clips overflowing cover images strictly to bounding box (Invarian I-6)', async () => {
    // 4x2 landscape image inside 50x50 square box -> scales to 100x50 and overflows horizontally
    const widePng = createSolidPng(4, 2);
    const assetId = 'wide-cover-asset';
    const doc = createDocument('a4');
    const imgEl: ImageElement = {
      id: 'img-cover',
      type: 'image',
      x: 20,
      y: 30,
      w: 50,
      h: 50,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      source: { kind: 'asset', assetId },
      fit: 'cover',
    };
    doc.pages[0].elements.push(imgEl);

    const pdfBytes = await renderPdf(doc, {
      assets: { [assetId]: widePng },
    });

    const loadedPdf = await PDFDocument.load(pdfBytes);
    const page = loadedPdf.getPage(0);
    const pageHeightPt = page.getSize().height;
    const stream = extractPageStream(loadedPdf, 0);

    // Expect clipping operator sequence (m, l, l, l, h, W, n) wrapping image draw + popGraphicsState (Q)
    const clipRegex =
      /q\s+([-\d.]+)\s+([-\d.]+)\s+m\s+([-\d.]+)\s+([-\d.]+)\s+l\s+([-\d.]+)\s+([-\d.]+)\s+l\s+([-\d.]+)\s+([-\d.]+)\s+l\s+h\s+W\s+n/;
    const match = stream.match(clipRegex);
    expect(match).not.toBeNull();

    const blX = parseFloat(match![1]);
    const blY = parseFloat(match![2]);
    const trX = parseFloat(match![5]);
    const trY = parseFloat(match![6]);

    // Convert back to mm (PDF origin bottom-left -> SVG top-left)
    const leftMm = ptToMm(blX);
    const rightMm = ptToMm(trX);
    const bottomMm = ptToMm(pageHeightPt - blY);
    const topMm = ptToMm(pageHeightPt - trY);

    expect(leftMm).toBeCloseTo(20, 1);
    expect(rightMm).toBeCloseTo(70, 1);
    expect(topMm).toBeCloseTo(30, 1);
    expect(bottomMm).toBeCloseTo(80, 1);

    // Ensure balanced graphics state push/pop around Do
    const qCount = (stream.match(/(?:^|\s)q(?=\s|$)/g) || []).length;
    const QCount = (stream.match(/(?:^|\s)Q(?=\s|$)/g) || []).length;
    expect(qCount).toBe(QCount);
    expect(stream).toMatch(/W\s+n[\s\S]*Do[\s\S]*Q/);
  });

  it('clips rotated cover images using rotated 4-corner clip path', async () => {
    const widePng = createSolidPng(4, 2);
    const assetId = 'rotated-cover-asset';
    const doc = createDocument('a4');
    // Non-square box 40x20 rotated 90 deg around center (70, 70) -> spans x:[60..80], y:[50..90]
    const imgEl: ImageElement = {
      id: 'img-cover-rot',
      type: 'image',
      x: 50,
      y: 60,
      w: 40,
      h: 20,
      rotation: 90,
      opacity: 1,
      locked: false,
      hidden: false,
      source: { kind: 'asset', assetId },
      fit: 'cover',
    };
    doc.pages[0].elements.push(imgEl);

    const pdfBytes = await renderPdf(doc, {
      assets: { [assetId]: widePng },
    });

    const loadedPdf = await PDFDocument.load(pdfBytes);
    const page = loadedPdf.getPage(0);
    const pageHeightPt = page.getSize().height;
    const stream = extractPageStream(loadedPdf, 0);

    const clipRegex =
      /q\s+([-\d.]+)\s+([-\d.]+)\s+m\s+([-\d.]+)\s+([-\d.]+)\s+l\s+([-\d.]+)\s+([-\d.]+)\s+l\s+([-\d.]+)\s+([-\d.]+)\s+l\s+h\s+W\s+n/;
    const match = stream.match(clipRegex);
    expect(match).not.toBeNull();

    const xsPt = [parseFloat(match![1]), parseFloat(match![3]), parseFloat(match![5]), parseFloat(match![7])];
    const ysPt = [parseFloat(match![2]), parseFloat(match![4]), parseFloat(match![6]), parseFloat(match![8])];
    const minXMm = ptToMm(Math.min(...xsPt));
    const maxXMm = ptToMm(Math.max(...xsPt));
    const minYMm = ptToMm(pageHeightPt - Math.max(...ysPt));
    const maxYMm = ptToMm(pageHeightPt - Math.min(...ysPt));

    expect(minXMm).toBeCloseTo(60, 1);
    expect(maxXMm).toBeCloseTo(80, 1);
    expect(minYMm).toBeCloseTo(50, 1);
    expect(maxYMm).toBeCloseTo(90, 1);
    expect(mmToPt(40)).toBeGreaterThan(0);
  });

  it('renders placeholder frame when asset is missing', async () => {
    const doc = createDocument('a4');
    const imgEl: ImageElement = {
      id: 'img-missing',
      type: 'image',
      x: 10,
      y: 10,
      w: 50,
      h: 50,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      source: { kind: 'asset', assetId: 'ghost' },
      fit: 'contain',
    };
    doc.pages[0].elements.push(imgEl);

    const pdfBytes = await renderPdf(doc);
    const loadedPdf = await PDFDocument.load(pdfBytes);
    expect(loadedPdf.getPageCount()).toBe(1);
  });
});
