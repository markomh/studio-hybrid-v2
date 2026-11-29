export interface ImageValidationResult {
  valid: boolean;
  error?: string;
  widthPx?: number;
  heightPx?: number;
  mime?: string;
}

/**
 * Validates image buffer using magic bytes (PNG/JPEG only) and size limit (5MB).
 * Returns pixel dimensions if valid.
 */
export function validateImage(buffer: Uint8Array): ImageValidationResult {
  // 5 MiB = 5 * 1024 * 1024 = 5,242,880 bytes
  const MAX_SIZE = 5242880;
  if (buffer.length > MAX_SIZE) {
    return { valid: false, error: 'image.tooLarge' };
  }

  // PNG Magic Bytes: 89 50 4E 47
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4E &&
    buffer[3] === 0x47
  ) {
    try {
      // IHDR starts at byte 12. Width at 16, Height at 20 (4 bytes big-endian)
      const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
      const width = view.getUint32(16);
      const height = view.getUint32(20);
      return { valid: true, widthPx: width, heightPx: height, mime: 'image/png' };
    } catch {
      return { valid: false, error: 'image.invalidFormat' };
    }
  }

  // JPEG Magic Bytes: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    try {
      let offset = 2;
      while (offset < buffer.length) {
        if (buffer[offset] === 0xff) {
          const marker = buffer[offset + 1];
          // SOF0 (Start Of Frame, Baseline DCT) or SOF2 (Progressive DCT)
          if (marker === 0xc0 || marker === 0xc2) {
            // SOF header: length(2), precision(1), height(2), width(2)
            const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
            const height = view.getUint16(offset + 5);
            const width = view.getUint16(offset + 7);
            return { valid: true, widthPx: width, heightPx: height, mime: 'image/jpeg' };
          }
          // Skip segment: FF XX [Length High] [Length Low]
          const length = (buffer[offset + 2] << 8) | buffer[offset + 3];
          offset += 2 + length;
        } else {
          offset++;
        }
      }
    } catch {
      // Fall through to invalid
    }
  }

  return { valid: false, error: 'image.invalidFormat' };
}

/**
 * Calculates effective DPI based on pixel width and print width in mm.
 * Formula: pixels / (mm / 25.4)
 */
export function calculateEffectiveDpi(widthPx: number, widthMm: number): number {
  if (widthMm <= 0) return 0;
  const widthInches = widthMm / 25.4;
  return Math.round(widthPx / widthInches);
}
