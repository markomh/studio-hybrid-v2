import JSZip from 'jszip';
import { Document } from '../schema';

export interface ExportManifest {
  name: string;
  pageCount: number;
  trim: {
    widthMm: number;
    heightMm: number;
  };
  preflightSummary: {
    errors: number;
    warnings: number;
  };
  appVersion: string;
  timestamp: string;
}

export interface BundleOptions {
  interiorPdf: Uint8Array;
  coverPdf?: Uint8Array;
  preflightSummary: {
    errors: number;
    warnings: number;
  };
  appVersion: string;
}

export async function createBundle(
  doc: Document,
  options: BundleOptions
): Promise<Uint8Array> {
  const zip = new JSZip();

  // 1. interior.pdf
  zip.file('interior.pdf', options.interiorPdf);

  // 2. cover.pdf (optional)
  if (options.coverPdf) {
    zip.file('cover.pdf', options.coverPdf);
  }

  // 3. manifest.json
  const manifest: ExportManifest = {
    name: doc.meta.name,
    pageCount: doc.pages.length,
    trim: {
      widthMm: doc.meta.trim.widthMm,
      heightMm: doc.meta.trim.heightMm,
    },
    preflightSummary: options.preflightSummary,
    appVersion: options.appVersion,
    timestamp: new Date().toISOString(),
  };

  zip.file('manifest.json', JSON.stringify(manifest, null, 2));

  return await zip.generateAsync({ type: 'uint8array' });
}
