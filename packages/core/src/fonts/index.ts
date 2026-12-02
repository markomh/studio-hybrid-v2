import type { Font } from 'fontkit';
import { EMBEDDED_FONTS } from './embeddedFonts';

export { EMBEDDED_FONTS } from './embeddedFonts';

export type FontFamily = 'sans' | 'serif' | 'comic' | 'mono';
export type FontWeight = 'normal' | 'bold';
export type FontStyle = 'normal' | 'italic';

export interface FontDescriptor {
  family: FontFamily;
  weight?: FontWeight;
  style?: FontStyle;
}

export function getFontFilePath(
  family: FontFamily,
  weight: FontWeight = 'normal',
  style: FontStyle = 'normal'
): string {
  const isBold = weight === 'bold';
  const isItalic = style === 'italic';

  let subDir = 'sans';
  let file = 'LiberationSans-Regular.ttf';

  switch (family) {
    case 'sans':
      subDir = 'sans';
      file = isBold
        ? 'LiberationSans-Bold.ttf'
        : isItalic
        ? 'LiberationSans-Italic.ttf'
        : 'LiberationSans-Regular.ttf';
      break;
    case 'serif':
      subDir = 'serif';
      file = isBold
        ? 'LiberationSerif-Bold.ttf'
        : isItalic
        ? 'LiberationSerif-Italic.ttf'
        : 'LiberationSerif-Regular.ttf';
      break;
    case 'mono':
      subDir = 'mono';
      file = isBold
        ? 'LiberationMono-Bold.ttf'
        : isItalic
        ? 'LiberationMono-Italic.ttf'
        : 'LiberationMono-Regular.ttf';
      break;
    case 'comic':
      subDir = 'comic';
      file = isBold ? 'ComicNeue-Bold.ttf' : 'ComicNeue-Regular.ttf';
      break;
  }

  if (typeof process !== 'undefined' && process.cwd) {
    const cwd = process.cwd();
    if (cwd.endsWith('packages/core')) {
      return `${cwd}/src/fonts/${subDir}/${file}`;
    }
    return `${cwd}/packages/core/src/fonts/${subDir}/${file}`;
  }

  return `${subDir}/${file}`;
}

const fontCache = new Map<string, Font>();

export function registerFont(key: string, font: Font): void {
  fontCache.set(key, font);
}

// Browser fallback font metrics
export function createFallbackFont(family: FontFamily, weight: FontWeight = 'normal') {
  const unitsPerEm = 1000;
  const isBold = weight === 'bold';
  const weightFactor = isBold ? 1.05 : 1.0;

  const getCharWidth = (char: string): number => {
    if (family === 'mono') {
      return 600;
    }
    if (char === ' ') return 278;
    if (/[ijlI1.,;:'!]/.test(char)) return 280 * weightFactor;
    if (/[mwMW@%&]/.test(char)) return 850 * weightFactor;
    if (/[A-Z]/.test(char)) return 680 * weightFactor;
    if (/[0-9]/.test(char)) return 550 * weightFactor;
    return 520 * weightFactor;
  };

  return {
    unitsPerEm,
    familyName: family,
    layout: (text: string) => {
      let advanceWidth = 0;
      const glyphs = [];
      for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const w = getCharWidth(char);
        advanceWidth += w;
        glyphs.push({
          id: i + 1,
          codePoints: [char.charCodeAt(0)],
          advanceWidth: w,
        });
      }
      return {
        advanceWidth,
        glyphs,
      };
    },
  };
}

export function loadFont(
  family: FontFamily,
  weight: FontWeight = 'normal',
  style: FontStyle = 'normal'
): Font {
  const key = `${family}-${weight}-${style}`;
  if (fontCache.has(key)) {
    return fontCache.get(key) as Font;
  }

  // In browser environments where filesystem is unavailable, provide accurate fallback metrics
  const fallback = createFallbackFont(family, weight);
  fontCache.set(key, fallback as Font);
  return fallback as Font;
}

export function isValidFontBuffer(buffer: Uint8Array): boolean {
  if (buffer.byteLength < 4) return false;
  const tag = String.fromCharCode(buffer[0], buffer[1], buffer[2], buffer[3]);
  return (
    (buffer[0] === 0x00 && buffer[1] === 0x01 && buffer[2] === 0x00 && buffer[3] === 0x00) ||
    tag === 'true' || tag === 'typ1' || tag === 'OTTO' || tag === 'ttcf'
  );
}

function decodeBase64(base64: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const input = base64.replace(/\s/g, '').replace(/=+$/, '');
  const output = new Uint8Array((input.length * 3) / 4);
  let outputOffset = 0;

  for (let index = 0; index < input.length; index += 4) {
    const a = alphabet.indexOf(input[index]);
    const b = alphabet.indexOf(input[index + 1]);
    const c = alphabet.indexOf(input[index + 2]);
    const d = alphabet.indexOf(input[index + 3]);
    if (a < 0 || b < 0 || (input[index + 2] && c < 0) || (input[index + 3] && d < 0)) {
      throw new Error('Base64 font tidak valid');
    }

    const value = (a << 18) | (b << 12) | ((c < 0 ? 0 : c) << 6) | (d < 0 ? 0 : d);
    output[outputOffset++] = (value >>> 16) & 0xff;
    if (c >= 0) output[outputOffset++] = (value >>> 8) & 0xff;
    if (d >= 0) output[outputOffset++] = value & 0xff;
  }

  return output.slice(0, outputOffset);
}

export function getEmbeddedFontBuffer(key: string): Uint8Array | null {
  const encoded = EMBEDDED_FONTS[key];
  if (!encoded) return null;
  try {
    const buffer = decodeBase64(encoded);
    return isValidFontBuffer(buffer) ? buffer : null;
  } catch {
    return null;
  }
}
