import { 
  Document, 
  slugify,
  VerifyPdfResult,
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

  // 2. Render PDF (Dynamic Import)
  const { renderPdf, verifyPdf } = await import('@studio-hybrid/core');
  
  const pdfBytes = await renderPdf(doc, {
    withBleed,
    grayscale: monochrome,
    onProgress,
    signal,
    assets: assetMap,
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
