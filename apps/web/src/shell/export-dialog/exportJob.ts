import { 
  Document, 
  slugify,
  VerifyPdfResult,
  FontFamily,
  FontWeight,
  FontStyle,
  getElementDefinition
} from '@studio-hybrid/core';

export interface ExportJobOptions {
  withBleed: boolean;
  monochrome: boolean;
  type: 'pdf' | 'zip';
  onProgress: (progress: number) => void;
  signal: AbortSignal;
  preflightSummary: {
    errors: number;
    warnings: number;
  };
}

export interface ExportJobResult {
  blob: Blob;
  filename: string;
  verification: VerifyPdfResult;
}

async function fetchFont(family: FontFamily, weight: FontWeight = 'normal', style: FontStyle = 'normal'): Promise<Uint8Array> {
  const isBold = weight === 'bold';
  const isItalic = style === 'italic';
  let subDir = 'sans';
  let file = 'LiberationSans-Regular.ttf';

  switch (family) {
    case 'sans':
      subDir = 'sans';
      file = isBold ? 'LiberationSans-Bold.ttf' : isItalic ? 'LiberationSans-Italic.ttf' : 'LiberationSans-Regular.ttf';
      break;
    case 'serif':
      subDir = 'serif';
      file = isBold ? 'LiberationSerif-Bold.ttf' : isItalic ? 'LiberationSerif-Italic.ttf' : 'LiberationSerif-Regular.ttf';
      break;
    case 'mono':
      subDir = 'mono';
      file = isBold ? 'LiberationMono-Bold.ttf' : isItalic ? 'LiberationMono-Italic.ttf' : 'LiberationMono-Regular.ttf';
      break;
    case 'comic':
      subDir = 'comic';
      file = isBold ? 'ComicNeue-Bold.ttf' : 'ComicNeue-Regular.ttf';
      break;
  }

  // Fetch from public fonts directory
  const response = await fetch(`/fonts/${subDir}/${file}`);
  if (!response.ok) throw new Error(`Failed to load font: ${file}`);
  const arrayBuffer = await response.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

export async function runExportJob(
  doc: Document,
  options: ExportJobOptions
): Promise<ExportJobResult> {
  const { withBleed, monochrome, type, onProgress, signal, preflightSummary } = options;

  // 1. Gather Assets
  const assetIds = new Set<string>();
  for (const page of doc.pages) {
    for (const el of page.elements) {
      const def = getElementDefinition(el);
      if (def?.getAssetIds) {
        def.getAssetIds(el).forEach((id: string) => assetIds.add(id));
      }
    }
  }

  const { getAssets } = await import('../../persistence/assets');
  const assetRecords = await getAssets(Array.from(assetIds));
  const assetMap: Record<string, Uint8Array> = {};
  for (const record of assetRecords) {
    assetMap[record.id] = new Uint8Array(await record.blob.arrayBuffer());
  }

  // 2. Gather Fonts
  // We'll pre-load common fonts or scan doc for fonts. 
  // For simplicity, we'll load the ones we use.
  const fontMap: Record<string, Uint8Array> = {};
  const families: FontFamily[] = ['sans', 'serif', 'mono', 'comic'];
  await Promise.all(families.map(async (f) => {
    try {
      const key = `${f}-normal-normal`;
      fontMap[key] = await fetchFont(f, 'normal', 'normal');
      if (f !== 'comic') {
         fontMap[`${f}-bold-normal`] = await fetchFont(f, 'bold', 'normal');
         fontMap[`${f}-normal-italic`] = await fetchFont(f, 'normal', 'italic');
      } else {
         fontMap[`${f}-bold-normal`] = await fetchFont(f, 'bold', 'normal');
      }
    } catch (e) {
      console.warn(`Font loading skipped for ${f}:`, e);
    }
  }));

  // 3. Render PDF (Dynamic Import)
  const { renderPdf, verifyPdf } = await import('@studio-hybrid/core');
  
  const pdfBytes = await renderPdf(doc, {
    withBleed,
    grayscale: monochrome,
    onProgress,
    signal,
    assets: assetMap,
    fontBuffers: fontMap,
  });

  // 4. Verify PDF
  const verification = await verifyPdf(pdfBytes, doc, { withBleed });

  // 5. Prepare result
  const baseFilename = slugify(doc.meta.name || 'buku-puzzle');
  let finalBytes = pdfBytes;
  let filename = `${baseFilename}-interior.pdf`;

  if (type === 'zip') {
    const { renderCoverPdf, createBundle } = await import('@studio-hybrid/core');
    
    let coverPdf: Uint8Array | undefined;
    if (doc.cover) {
      coverPdf = await renderCoverPdf(doc, {
        withBleed: true,
        grayscale: monochrome,
        fontBuffers: fontMap,
        assets: assetMap,
      });
    }

    finalBytes = await createBundle(doc, {
      interiorPdf: pdfBytes,
      coverPdf,
      preflightSummary,
      appVersion: '0.1.0',
    });
    filename = `${baseFilename}-bundle.zip`;
  }

  const mimeType = type === 'pdf' ? 'application/pdf' : 'application/zip';
  const blob = new Blob([finalBytes as BlobPart], { type: mimeType });

  return {
    blob,
    filename,
    verification,
  };
}
