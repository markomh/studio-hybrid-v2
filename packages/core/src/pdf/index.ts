import {
  PDFDocument,
  rgb,
  grayscale,
  PDFFont,
  PDFDict,
  PDFArray,
  PDFName,
  degrees,
  StandardFonts,
  pushGraphicsState,
  popGraphicsState,
  moveTo,
  lineTo,
  closePath,
  clip,
  endPath,
} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { Document } from '../schema';
import { layout } from '../layout';
import { mmToPt, ptToMm } from '../units';
import { getEmbeddedFontBuffer, getFontFilePath, isValidFontBuffer, FontFamily, FontWeight, FontStyle } from '../fonts';

export interface RenderPdfOptions {
  withBleed?: boolean;
  grayscale?: boolean;
  fontBuffers?: Record<string, Uint8Array>;
  assets?: Record<string, Uint8Array>;
  onProgress?: (progress: number) => void;
  signal?: AbortSignal;
  freezeDate?: Date;
}

function parseColor(hex: string, isGrayscale?: boolean) {
  if (!hex || hex === 'none' || hex === 'transparent' || hex === 'undefined') {
    return rgb(0, 0, 0);
  }
  let cleanHex = hex.replace('#', '');
  if (cleanHex.length === 3) {
    cleanHex = cleanHex
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const parsedR = parseInt(cleanHex.slice(0, 2), 16) / 255;
  const parsedG = parseInt(cleanHex.slice(2, 4), 16) / 255;
  const parsedB = parseInt(cleanHex.slice(4, 6), 16) / 255;
  const r = Number.isFinite(parsedR) ? parsedR : 0;
  const g = Number.isFinite(parsedG) ? parsedG : 0;
  const b = Number.isFinite(parsedB) ? parsedB : 0;

  if (isGrayscale) {
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    return grayscale(gray);
  }

  return rgb(r, g, b);
}

export async function renderPdf(
  doc: Document,
  options: RenderPdfOptions = {}
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  if (options.freezeDate) {
    pdfDoc.setCreationDate(options.freezeDate);
    pdfDoc.setModificationDate(options.freezeDate);
  }

  const trim = doc.meta.trim;
  const bleedMm = options.withBleed ? doc.meta.bleedMm : 0;
  const pageWidthMm = trim.widthMm + (options.withBleed ? 2 * bleedMm : 0);
  const pageHeightMm = trim.heightMm + (options.withBleed ? 2 * bleedMm : 0);

  const pageWidthPt = mmToPt(pageWidthMm);
  const pageHeightPt = mmToPt(pageHeightMm);
  const bleedOffsetMm = options.withBleed ? bleedMm : 0;

  const fontCache = new Map<string, PDFFont>();

  const getOrEmbedFont = async (
    family: FontFamily,
    weight: FontWeight = 'normal',
    style: FontStyle = 'normal'
  ): Promise<PDFFont> => {
    const key = `${family}-${weight}-${style}`;
    if (fontCache.has(key)) {
      return fontCache.get(key) as PDFFont;
    }

    let buffer: Uint8Array | null = null;
    const override = options.fontBuffers?.[key];
    if (override && isValidFontBuffer(override)) {
      buffer = override;
    } else {
      buffer = getEmbeddedFontBuffer(key);
    }

    if (!buffer) {
      try {
        const fs = await import('fs');
        const filePath = getFontFilePath(family, weight, style);
        if (fs.existsSync(filePath)) {
          const candidate = fs.readFileSync(filePath);
          if (isValidFontBuffer(candidate)) buffer = candidate;
        } else {
          const alt1 = filePath.replace('/packages/core/packages/core/', '/packages/core/');
          const alt2 = filePath.includes('/packages/core/')
            ? filePath.replace('/packages/core/', '/')
            : filePath.replace('/src/fonts/', '/packages/core/src/fonts/');

          if (fs.existsSync(alt1)) {
            const candidate = fs.readFileSync(alt1);
            if (isValidFontBuffer(candidate)) buffer = candidate;
          } else if (fs.existsSync(alt2)) {
            const candidate = fs.readFileSync(alt2);
            if (isValidFontBuffer(candidate)) buffer = candidate;
          }
        }
      } catch {
        // Browser environment: embedded font remains the primary source.
      }
    }

    if (!buffer) {
      console.warn(`Font ${key} buffer not found, using StandardFonts fallback.`);
      let standardFont = StandardFonts.Helvetica;
      if (family === 'serif') {
        if (weight === 'bold' && style === 'italic') {
          standardFont = StandardFonts.TimesRomanBoldItalic;
        } else if (weight === 'bold') {
          standardFont = StandardFonts.TimesRomanBold;
        } else if (style === 'italic') {
          standardFont = StandardFonts.TimesRomanItalic;
        } else {
          standardFont = StandardFonts.TimesRoman;
        }
      } else if (family === 'mono') {
        if (weight === 'bold' && style === 'italic') {
          standardFont = StandardFonts.CourierBoldOblique;
        } else if (weight === 'bold') {
          standardFont = StandardFonts.CourierBold;
        } else if (style === 'italic') {
          standardFont = StandardFonts.CourierOblique;
        } else {
          standardFont = StandardFonts.Courier;
        }
      } else {
        if (weight === 'bold' && style === 'italic') {
          standardFont = StandardFonts.HelveticaBoldOblique;
        } else if (weight === 'bold') {
          standardFont = StandardFonts.HelveticaBold;
        } else if (style === 'italic') {
          standardFont = StandardFonts.HelveticaOblique;
        } else {
          standardFont = StandardFonts.Helvetica;
        }
      }
      const standardEmbedded = await pdfDoc.embedStandardFont(standardFont);
      fontCache.set(key, standardEmbedded);
      return standardEmbedded;
    }

    // Validate font buffer before embedding
    if (!isValidFontBuffer(buffer)) {
      console.warn(`Invalid font buffer for ${key}, using StandardFonts fallback.`);
      let standardFont = StandardFonts.Helvetica;
      if (family === 'serif') {
        if (weight === 'bold' && style === 'italic') {
          standardFont = StandardFonts.TimesRomanBoldItalic;
        } else if (weight === 'bold') {
          standardFont = StandardFonts.TimesRomanBold;
        } else if (style === 'italic') {
          standardFont = StandardFonts.TimesRomanItalic;
        } else {
          standardFont = StandardFonts.TimesRoman;
        }
      } else if (family === 'mono') {
        if (weight === 'bold' && style === 'italic') {
          standardFont = StandardFonts.CourierBoldOblique;
        } else if (weight === 'bold') {
          standardFont = StandardFonts.CourierBold;
        } else if (style === 'italic') {
          standardFont = StandardFonts.CourierOblique;
        } else {
          standardFont = StandardFonts.Courier;
        }
      } else {
        if (weight === 'bold' && style === 'italic') {
          standardFont = StandardFonts.HelveticaBoldOblique;
        } else if (weight === 'bold') {
          standardFont = StandardFonts.HelveticaBold;
        } else if (style === 'italic') {
          standardFont = StandardFonts.HelveticaOblique;
        } else {
          standardFont = StandardFonts.Helvetica;
        }
      }
      const standardEmbedded = await pdfDoc.embedStandardFont(standardFont);
      fontCache.set(key, standardEmbedded);
      return standardEmbedded;
    }

    const embeddedFont = await pdfDoc.embedFont(buffer, { subset: true });
    fontCache.set(key, embeddedFont);
    return embeddedFont;
  };

  const transformCoords = (
    x: number,
    y: number,
    rotation: number,
    center?: { x: number; y: number }
  ) => {
    if (!rotation || !center) return { x, y };
    const rad = (rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const dx = x - center.x;
    const dy = y - center.y;
    return {
      x: center.x + dx * cos - dy * sin,
      y: center.y + dx * sin + dy * cos,
    };
  };

  const parseSvgPathToPoints = (d: string): Array<Array<{ x: number; y: number }>> => {
    const subpaths: Array<Array<{ x: number; y: number }>> = [];
    let currentSubpath: Array<{ x: number; y: number }> = [];
    let curX = 0;
    let curY = 0;
    let startX = 0;
    let startY = 0;

    const tokens = d.match(/([a-df-z]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?)/gi) || [];
    let i = 0;
    let lastCmd = '';

    while (i < tokens.length) {
      const token = tokens[i];
      if (/^[a-df-z]$/i.test(token)) {
        lastCmd = token;
        i++;
      }

      const cmd = lastCmd;
      if (cmd === 'M' || cmd === 'm') {
        const x = parseFloat(tokens[i++]);
        const y = parseFloat(tokens[i++]);
        curX = cmd === 'M' ? x : curX + x;
        curY = cmd === 'M' ? y : curY + y;
        startX = curX;
        startY = curY;
        if (currentSubpath.length > 0) {
          subpaths.push(currentSubpath);
        }
        currentSubpath = [{ x: curX, y: curY }];
        lastCmd = cmd === 'M' ? 'L' : 'l';
      } else if (cmd === 'L' || cmd === 'l') {
        const x = parseFloat(tokens[i++]);
        const y = parseFloat(tokens[i++]);
        curX = cmd === 'L' ? x : curX + x;
        curY = cmd === 'L' ? y : curY + y;
        currentSubpath.push({ x: curX, y: curY });
      } else if (cmd === 'H' || cmd === 'h') {
        const x = parseFloat(tokens[i++]);
        curX = cmd === 'H' ? x : curX + x;
        currentSubpath.push({ x: curX, y: curY });
      } else if (cmd === 'V' || cmd === 'v') {
        const y = parseFloat(tokens[i++]);
        curY = cmd === 'V' ? y : curY + y;
        currentSubpath.push({ x: curX, y: curY });
      } else if (cmd === 'Z' || cmd === 'z') {
        if (currentSubpath.length > 0) {
          currentSubpath.push({ x: startX, y: startY });
          subpaths.push(currentSubpath);
          currentSubpath = [];
        }
        curX = startX;
        curY = startY;
      } else {
        i++;
      }
    }

    if (currentSubpath.length > 0) {
      subpaths.push(currentSubpath);
    }

    return subpaths;
  };

  const totalPages = doc.pages.length;
  for (let pageIndex = 0; pageIndex < totalPages; pageIndex++) {
    if (options.signal?.aborted) {
      throw new Error('Export aborted');
    }

    const page = doc.pages[pageIndex];
    const pdfPage = pdfDoc.addPage([pageWidthPt, pageHeightPt]);
    const layoutResult = layout(doc, page.id);

    for (const primitive of layoutResult.primitives) {
      if (primitive.export === false) continue;

      const rotation = primitive.rotation || 0;
      const center = primitive.rotationCenter;

      const parseDash = (dashArray?: string) => {
        if (!dashArray) return undefined;
        const parts = dashArray.split(/\s+/).map((s) => Number(mmToPt(parseFloat(s)).toFixed(2)));
        return parts.length >= 2 ? parts : undefined;
      };

      switch (primitive.kind) {
        case 'text': {
          const weight = primitive.bold ? 'bold' : 'normal';
          const style = primitive.italic ? 'italic' : 'normal';
          const font = await getOrEmbedFont(primitive.fontFamily, weight, style);
          const color = parseColor(primitive.color, options.grayscale);

          const { x: xMm, y: yMm } = transformCoords(primitive.x, primitive.y, rotation, center);
          const xPt = mmToPt(xMm + bleedOffsetMm);
          const yPt = pageHeightPt - mmToPt(yMm + bleedOffsetMm);

          const textContent = primitive.caps ? primitive.text.toUpperCase() : primitive.text;

          pdfPage.drawText(textContent, {
            x: xPt,
            y: yPt,
            size: primitive.fontSizePt,
            font,
            color,
            rotate: rotation ? degrees(-rotation) : undefined,
            opacity: primitive.opacity,
          });
          break;
        }
        case 'rect': {
          const hasFill = primitive.fill && primitive.fill !== 'none' && primitive.fill !== 'transparent';
          const hasStroke = primitive.stroke && primitive.stroke !== 'none' && primitive.stroke !== 'transparent';
          const color = hasFill ? parseColor(primitive.fill!, options.grayscale) : undefined;
          const strokeColor = hasStroke
            ? parseColor(primitive.stroke!, options.grayscale)
            : undefined;

          const { x: xMm, y: yMm } = transformCoords(primitive.x, primitive.y, rotation, center);
          const xPt = mmToPt(xMm + bleedOffsetMm);
          const yPt = pageHeightPt - mmToPt(yMm + bleedOffsetMm);
          const dashParts = parseDash(primitive.strokeDasharray);

          pdfPage.drawRectangle({
            x: xPt,
            y: yPt - mmToPt(primitive.height),
            width: mmToPt(primitive.width),
            height: mmToPt(primitive.height),
            color,
            borderColor: strokeColor,
            borderWidth: primitive.strokeWidth ? mmToPt(primitive.strokeWidth) : 0,
            borderDashArray: dashParts,
            borderDashPhase: dashParts ? 0 : undefined,
            rotate: rotation ? degrees(-rotation) : undefined,
            opacity: primitive.opacity,
          });
          break;
        }
        case 'line': {
          const strokeColor = parseColor(primitive.stroke, options.grayscale);

          const { x: x1Mm, y: y1Mm } = transformCoords(primitive.x1, primitive.y1, rotation, center);
          const { x: x2Mm, y: y2Mm } = transformCoords(primitive.x2, primitive.y2, rotation, center);
          const dashParts = parseDash(primitive.strokeDasharray);

          pdfPage.drawLine({
            start: {
              x: mmToPt(x1Mm + bleedOffsetMm),
              y: pageHeightPt - mmToPt(y1Mm + bleedOffsetMm),
            },
            end: {
              x: mmToPt(x2Mm + bleedOffsetMm),
              y: pageHeightPt - mmToPt(y2Mm + bleedOffsetMm),
            },
            color: strokeColor,
            thickness: mmToPt(primitive.strokeWidth),
            opacity: primitive.opacity,
            dashArray: dashParts,
            dashPhase: dashParts ? 0 : undefined,
          });
          break;
        }
        case 'path': {
          const hasFill =
            primitive.fill &&
            primitive.fill !== 'none' &&
            primitive.fill !== 'transparent' &&
            primitive.fill !== 'undefined';
          const color = hasFill ? parseColor(primitive.fill!, options.grayscale) : undefined;
          const strokeColor =
            primitive.stroke && primitive.stroke !== 'none'
              ? parseColor(primitive.stroke, options.grayscale)
              : undefined;

          const dashParts = parseDash(primitive.strokeDasharray);
          const subpaths = parseSvgPathToPoints(primitive.d);

          // Vector line rendering locked to maze grid with exact coordinates (F2-10 / hotfix)
          if (strokeColor && subpaths.length > 0) {
            for (const subpath of subpaths) {
              for (let i = 0; i < subpath.length - 1; i++) {
                const p1 = subpath[i];
                const p2 = subpath[i + 1];

                const { x: t1X, y: t1Y } = transformCoords(p1.x, p1.y, rotation, center);
                const { x: t2X, y: t2Y } = transformCoords(p2.x, p2.y, rotation, center);

                const x1Pt = mmToPt(t1X + bleedOffsetMm);
                const y1Pt = pageHeightPt - mmToPt(t1Y + bleedOffsetMm);
                const x2Pt = mmToPt(t2X + bleedOffsetMm);
                const y2Pt = pageHeightPt - mmToPt(t2Y + bleedOffsetMm);

                pdfPage.drawLine({
                  start: { x: x1Pt, y: y1Pt },
                  end: { x: x2Pt, y: y2Pt },
                  color: strokeColor,
                  thickness: mmToPt(primitive.strokeWidth || 0.5),
                  opacity: primitive.opacity,
                  dashArray: dashParts,
                  dashPhase: dashParts ? 0 : undefined,
                });
              }
            }
          }

          // Filled polygon path rendering with transformed PDF points
          if (hasFill && subpaths.length > 0) {
            let pdfD = '';
            for (const subpath of subpaths) {
              for (let i = 0; i < subpath.length; i++) {
                const pt = transformCoords(subpath[i].x, subpath[i].y, rotation, center);
                const xPt = mmToPt(pt.x + bleedOffsetMm);
                const yPt = pageHeightPt - mmToPt(pt.y + bleedOffsetMm);
                pdfD += i === 0 ? `M ${xPt.toFixed(2)} ${yPt.toFixed(2)}` : ` L ${xPt.toFixed(2)} ${yPt.toFixed(2)}`;
              }
              pdfD += ' Z';
            }
            pdfPage.drawSvgPath(pdfD, {
              x: 0,
              y: 0,
              color,
              borderColor: strokeColor,
              borderWidth: strokeColor && primitive.strokeWidth ? mmToPt(primitive.strokeWidth) : 0,
              scale: 1,
              opacity: primitive.opacity,
            });
          }
          break;
        }
        case 'ellipse': {
          const color = primitive.fill ? parseColor(primitive.fill, options.grayscale) : undefined;
          const strokeColor = primitive.stroke
            ? parseColor(primitive.stroke, options.grayscale)
            : undefined;

          const { x: cxMm, y: cyMm } = transformCoords(primitive.cx, primitive.cy, rotation, center);
          const dashParts = parseDash(primitive.strokeDasharray);

          pdfPage.drawEllipse({
            x: mmToPt(cxMm + bleedOffsetMm),
            y: pageHeightPt - mmToPt(cyMm + bleedOffsetMm),
            xScale: mmToPt(primitive.rx),
            yScale: mmToPt(primitive.ry),
            color,
            borderColor: strokeColor,
            borderWidth: primitive.strokeWidth ? mmToPt(primitive.strokeWidth) : 0,
            borderDashArray: dashParts,
            borderDashPhase: dashParts ? 0 : undefined,
            rotate: rotation ? degrees(-rotation) : undefined,
            opacity: primitive.opacity,
          });
          break;
        }
        case 'image': {
          const { x: xMm, y: yMm } = transformCoords(primitive.x, primitive.y, rotation, center);
          const xPt = mmToPt(xMm + bleedOffsetMm);
          const yPt = pageHeightPt - mmToPt(yMm + bleedOffsetMm);
          const widthPt = mmToPt(primitive.width);
          const heightPt = mmToPt(primitive.height);

          const assetBuffer = options.assets?.[primitive.assetId];

          if (primitive.assetId === '__placeholder__' || !assetBuffer) {
            // Render placeholder frame
            pdfPage.drawRectangle({
              x: xPt,
              y: yPt - heightPt,
              width: widthPt,
              height: heightPt,
              borderColor: rgb(0.8, 0.8, 0.8),
              borderWidth: 1,
              color: rgb(0.95, 0.95, 0.95),
              rotate: rotation ? degrees(-rotation) : undefined,
            });
            pdfPage.drawText(assetBuffer ? 'Rendering...' : 'Missing Asset', {
              x: xPt + widthPt / 2 - 20,
              y: yPt - heightPt / 2,
              size: 8,
              color: rgb(0.5, 0.5, 0.5),
              rotate: rotation ? degrees(-rotation) : undefined,
            });
          } else {
            try {
              // Embed original pixels
              const pdfImage = assetBuffer[0] === 0x89 
                ? await pdfDoc.embedPng(assetBuffer) 
                : await pdfDoc.embedJpg(assetBuffer);

              const imgW = pdfImage.width;
              const imgH = pdfImage.height;
              let drawW = widthPt;
              let drawH = heightPt;
              let offsetX = 0;
              let offsetY = 0;

              if (primitive.fit === 'contain') {
                const scale = Math.min(widthPt / imgW, heightPt / imgH);
                drawW = imgW * scale;
                drawH = imgH * scale;
                offsetX = (widthPt - drawW) / 2;
                offsetY = (heightPt - drawH) / 2;
              } else if (primitive.fit === 'cover') {
                const scale = Math.max(widthPt / imgW, heightPt / imgH);
                drawW = imgW * scale;
                drawH = imgH * scale;
                offsetX = (widthPt - drawW) / 2;
                offsetY = (heightPt - drawH) / 2;
              }

              const blImgMm = transformCoords(
                primitive.x + ptToMm(offsetX),
                primitive.y + ptToMm(offsetY + drawH),
                rotation,
                center
              );
              const drawXPt = mmToPt(blImgMm.x + bleedOffsetMm);
              const drawYPt = pageHeightPt - mmToPt(blImgMm.y + bleedOffsetMm);

              if (primitive.fit === 'cover') {
                const toPt = (pt: { x: number; y: number }) => ({
                  x: mmToPt(pt.x + bleedOffsetMm),
                  y: pageHeightPt - mmToPt(pt.y + bleedOffsetMm),
                });
                const tlPt = toPt(transformCoords(primitive.x, primitive.y, rotation, center));
                const trPt = toPt(
                  transformCoords(primitive.x + primitive.width, primitive.y, rotation, center)
                );
                const brPt = toPt(
                  transformCoords(
                    primitive.x + primitive.width,
                    primitive.y + primitive.height,
                    rotation,
                    center
                  )
                );
                const blPt = toPt(
                  transformCoords(primitive.x, primitive.y + primitive.height, rotation, center)
                );

                pdfPage.pushOperators(
                  pushGraphicsState(),
                  moveTo(blPt.x, blPt.y),
                  lineTo(brPt.x, brPt.y),
                  lineTo(trPt.x, trPt.y),
                  lineTo(tlPt.x, tlPt.y),
                  closePath(),
                  clip(),
                  endPath()
                );
              }

              pdfPage.drawImage(pdfImage, {
                x: drawXPt,
                y: drawYPt,
                width: drawW,
                height: drawH,
                opacity: primitive.opacity,
                rotate: rotation ? degrees(-rotation) : undefined,
              });

              if (primitive.fit === 'cover') {
                pdfPage.pushOperators(popGraphicsState());
              }
            } catch {
              // Fallback for failed embedding
              pdfPage.drawRectangle({
                x: xPt,
                y: yPt - heightPt,
                width: widthPt,
                height: heightPt,
                color: rgb(1, 0.9, 0.9),
                borderColor: rgb(1, 0, 0),
                borderWidth: 1,
              });
            }
          }
          break;
        }
        default: {
          const kindValue = Reflect.get(primitive, 'kind');
          const elementIdValue = Reflect.get(primitive, 'elementId');
          throw new UnsupportedPrimitiveError(
            typeof kindValue === 'string' ? kindValue : 'unknown',
            typeof elementIdValue === 'string' ? elementIdValue : undefined
          );
        }
      }
    }

    if (options.onProgress) {
      options.onProgress((pageIndex + 1) / totalPages);
    }
    // Yield to event loop to prevent UI freezing
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  return await pdfDoc.save();
}

import { coverGeometry } from '../book/cover';

export async function renderCoverPdf(
  doc: Document,
  options: RenderPdfOptions = {}
): Promise<Uint8Array> {
  const geom = coverGeometry(doc.meta, doc.pages.length);
  const totalWidthMm = geom.totalWidthMm;
  const totalHeightMm = geom.totalHeightMm;
  const bleedMm = doc.meta.bleedMm;

  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  if (options.freezeDate) {
    pdfDoc.setCreationDate(options.freezeDate);
    pdfDoc.setModificationDate(options.freezeDate);
  }

  const pageWidthPt = mmToPt(totalWidthMm);
  const pageHeightPt = mmToPt(totalHeightMm);
  const bleedOffsetMm = bleedMm;

  const fontCache = new Map<string, PDFFont>();

  const getOrEmbedFont = async (
    family: FontFamily,
    weight: FontWeight = 'normal',
    style: FontStyle = 'normal'
  ): Promise<PDFFont> => {
    const key = `${family}-${weight}-${style}`;
    if (fontCache.has(key)) {
      return fontCache.get(key) as PDFFont;
    }

    let buffer: Uint8Array | null = null;
    const override = options.fontBuffers?.[key];
    if (override && isValidFontBuffer(override)) {
      buffer = override;
    } else {
      buffer = getEmbeddedFontBuffer(key);
    }

    if (!buffer) {
      try {
        const fs = await import('fs');
        const filePath = getFontFilePath(family, weight, style);
        if (fs.existsSync(filePath)) {
          const candidate = fs.readFileSync(filePath);
          if (isValidFontBuffer(candidate)) buffer = candidate;
        } else {
          const alt1 = filePath.replace('/packages/core/packages/core/', '/packages/core/');
          const alt2 = filePath.includes('/packages/core/')
            ? filePath.replace('/packages/core/', '/')
            : filePath.replace('/src/fonts/', '/packages/core/src/fonts/');

          if (fs.existsSync(alt1)) {
            const candidate = fs.readFileSync(alt1);
            if (isValidFontBuffer(candidate)) buffer = candidate;
          } else if (fs.existsSync(alt2)) {
            const candidate = fs.readFileSync(alt2);
            if (isValidFontBuffer(candidate)) buffer = candidate;
          }
        }
      } catch {
        // browser or fallback
      }
    }

    if (!buffer) {
      const standardEmbedded = await pdfDoc.embedStandardFont(StandardFonts.Helvetica);
      fontCache.set(key, standardEmbedded);
      return standardEmbedded;
    }

    // Validate font buffer before embedding
    if (!isValidFontBuffer(buffer)) {
      const standardEmbedded = await pdfDoc.embedStandardFont(StandardFonts.Helvetica);
      fontCache.set(key, standardEmbedded);
      return standardEmbedded;
    }

    const embeddedFont = await pdfDoc.embedFont(buffer, { subset: true });
    fontCache.set(key, embeddedFont);
    return embeddedFont;
  };

  const transformCoords = (
    x: number,
    y: number,
    rotation: number,
    center?: { x: number; y: number }
  ) => {
    if (!rotation || !center) return { x, y };
    const rad = (rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const dx = x - center.x;
    const dy = y - center.y;
    return {
      x: center.x + dx * cos - dy * sin,
      y: center.y + dx * sin + dy * cos,
    };
  };

  const pdfPage = pdfDoc.addPage([pageWidthPt, pageHeightPt]);

  // Paper background
  pdfPage.drawRectangle({
    x: 0,
    y: 0,
    width: pageWidthPt,
    height: pageHeightPt,
    color: parseColor(doc.meta.paper === 'cream' ? '#fbf8ee' : '#ffffff', options.grayscale),
  });

  const layoutResult = layout(doc, doc.cover ? doc.cover.page.id : 'cover');

  for (const primitive of layoutResult.primitives) {
    if (primitive.export === false) continue;

    const rotation = primitive.rotation || 0;
    const center = primitive.rotationCenter;

    switch (primitive.kind) {
      case 'text': {
        const weight = primitive.bold ? 'bold' : 'normal';
        const style = primitive.italic ? 'italic' : 'normal';
        const font = await getOrEmbedFont(primitive.fontFamily, weight, style);
        const color = parseColor(primitive.color, options.grayscale);

        const { x: xMm, y: yMm } = transformCoords(primitive.x, primitive.y, rotation, center);
        const xPt = mmToPt(xMm + bleedOffsetMm);
        const yPt = pageHeightPt - mmToPt(yMm + bleedOffsetMm);

        const textContent = primitive.caps ? primitive.text.toUpperCase() : primitive.text;

        pdfPage.drawText(textContent, {
          x: xPt,
          y: yPt,
          size: primitive.fontSizePt,
          font,
          color,
          rotate: rotation ? degrees(-rotation) : undefined,
          opacity: primitive.opacity,
        });
        break;
      }
      case 'rect': {
        const hasFill = primitive.fill && primitive.fill !== 'none' && primitive.fill !== 'transparent';
        const hasStroke = primitive.stroke && primitive.stroke !== 'none' && primitive.stroke !== 'transparent';
        const color = hasFill ? parseColor(primitive.fill!, options.grayscale) : undefined;
        const strokeColor = hasStroke ? parseColor(primitive.stroke!, options.grayscale) : undefined;

        const { x: xMm, y: yMm } = transformCoords(primitive.x, primitive.y, rotation, center);
        const xPt = mmToPt(xMm + bleedOffsetMm);
        const yPt = pageHeightPt - mmToPt(yMm + bleedOffsetMm);

        pdfPage.drawRectangle({
          x: xPt,
          y: yPt - mmToPt(primitive.height),
          width: mmToPt(primitive.width),
          height: mmToPt(primitive.height),
          color,
          borderColor: strokeColor,
          borderWidth: primitive.strokeWidth ? mmToPt(primitive.strokeWidth) : 0,
          rotate: rotation ? degrees(-rotation) : undefined,
          opacity: primitive.opacity,
        });
        break;
      }
      default: {
        const kindValue = Reflect.get(primitive, 'kind');
        const elementIdValue = Reflect.get(primitive, 'elementId');
        throw new UnsupportedPrimitiveError(
          typeof kindValue === 'string' ? kindValue : 'unknown',
          typeof elementIdValue === 'string' ? elementIdValue : undefined
        );
      }
    }
  }

  return await pdfDoc.save();
}

export type PdfVerifyError = 'page_count_mismatch' | 'page_size_mismatch' | 'font_not_embedded';

export interface VerifyPdfResult {
  valid: boolean;
  errors: PdfVerifyError[];
}

export async function verifyPdf(
  bytes: Uint8Array,
  doc: Document,
  options: { withBleed?: boolean } = {}
): Promise<VerifyPdfResult> {
  const pdfDoc = await PDFDocument.load(bytes);
  const errors: PdfVerifyError[] = [];

  // Check page count
  if (pdfDoc.getPageCount() !== doc.pages.length) {
    errors.push('page_count_mismatch');
  }

  // Check dimensions
  const trim = doc.meta.trim;
  const bleedMm = options.withBleed ? doc.meta.bleedMm : 0;
  const expectedWidthMm = trim.widthMm + (options.withBleed ? 2 * bleedMm : 0);
  const expectedHeightMm = trim.heightMm + (options.withBleed ? 2 * bleedMm : 0);
  
  const expectedWidthPt = mmToPt(expectedWidthMm);
  const expectedHeightPt = mmToPt(expectedHeightMm);

  const pages = pdfDoc.getPages();
  for (const page of pages) {
    const { width, height } = page.getSize();
    // Allow ±0.05 mm tolerance as per requirement
    const tolerancePt = mmToPt(0.05);
    if (
      Math.abs(width - expectedWidthPt) > tolerancePt ||
      Math.abs(height - expectedHeightPt) > tolerancePt
    ) {
      if (!errors.includes('page_size_mismatch')) {
        errors.push('page_size_mismatch');
      }
    }
  }

  // Check font embedding
  // pdf-lib's font handling: when embedding, it creates a font object. 
  // We check if all fonts in the PDF are indeed embedded.
  // In pdf-lib, loaded fonts are usually embedded if they were added via embedFont.
  // A more robust check would involve looking at the PDF structure (Font descriptor /BaseFont etc)
  // but pdf-lib's high level API doesn't expose "isEmbedded" for loaded documents easily.
  // However, the requirement is to verify.
  
  const context = pdfDoc.context;
  const indirectObjects = context.enumerateIndirectObjects();
  let fontFound = false;
  let allFontsEmbedded = true;

  for (const [, obj] of indirectObjects) {
    if (obj instanceof PDFDict) {
      const type = obj.lookup(PDFName.of('Type'))?.toString();
      if (type === '/Font') {
        fontFound = true;
        const subtype = obj.lookup(PDFName.of('Subtype'))?.toString();

        if (subtype === '/Type0') {
          const descendants = obj.lookup(PDFName.of('DescendantFonts'));
          if (descendants instanceof PDFArray) {
            const descendantRef = descendants.get(0);
            const descendant = context.lookup(descendantRef);
            if (descendant instanceof PDFDict) {
              const descriptorRef = descendant.lookup(PDFName.of('FontDescriptor'));
              const descriptor = context.lookup(descriptorRef);
              if (descriptor instanceof PDFDict) {
                if (!descriptor.lookup(PDFName.of('FontFile2')) &&
                    !descriptor.lookup(PDFName.of('FontFile3'))) {
                  allFontsEmbedded = false;
                }
              }
            }
          }
        } else if (subtype === '/TrueType' || subtype === '/Type1') {
          const descriptorRef = obj.lookup(PDFName.of('FontDescriptor'));
          const descriptor = context.lookup(descriptorRef);
          if (descriptor instanceof PDFDict) {
            if (!descriptor.lookup(PDFName.of('FontFile')) &&
                !descriptor.lookup(PDFName.of('FontFile2')) &&
                !descriptor.lookup(PDFName.of('FontFile3'))) {
              allFontsEmbedded = false;
            }
          } else {
            allFontsEmbedded = false;
          }
        }
      }
    }
  }

  if (fontFound && !allFontsEmbedded) {
    errors.push('font_not_embedded');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export class UnsupportedPrimitiveError extends Error {
  readonly kind: string;
  readonly elementId: string | undefined;

  constructor(kind: string, elementId?: string) {
    super(`Primitif PDF tidak didukung: ${kind}${elementId ? ` (elemen ${elementId})` : ''}`);
    this.name = 'UnsupportedPrimitiveError';
    this.kind = kind;
    this.elementId = elementId;
  }
}
