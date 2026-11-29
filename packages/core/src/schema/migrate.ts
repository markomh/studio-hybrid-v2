import { z } from 'zod';
import { Document, DocumentSchema, DocumentMetaSchema, PageSchema } from './index';

export const DocumentSchemaV1 = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),
  meta: DocumentMetaSchema,
  pages: z.array(PageSchema),
});

export function migrate(doc: unknown): Document {
  if (!doc || typeof doc !== 'object') {
    throw new Error('Dokumen tidak valid: harus berupa objek.');
  }

  const raw = doc as Record<string, unknown>;

  if (raw.schemaVersion === undefined || raw.schemaVersion === null) {
    throw new Error('Dokumen ditolak: properti schemaVersion tidak ditemukan.');
  }

  if (raw.schemaVersion === 1) {
    const v1 = DocumentSchemaV1.parse(doc);
    const v2Candidate = {
      ...v1,
      schemaVersion: 2 as const,
      cover: undefined,
    };
    return DocumentSchema.parse(v2Candidate);
  }

  if (raw.schemaVersion === 2) {
    return DocumentSchema.parse(doc);
  }

  throw new Error(`Migrasi untuk schemaVersion ${raw.schemaVersion} belum didukung.`);
}
