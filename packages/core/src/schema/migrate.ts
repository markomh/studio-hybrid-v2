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
    return DocumentSchema.parse(normalizePuzzleElements(v2Candidate));
  }

  if (raw.schemaVersion === 2) {
    return DocumentSchema.parse(normalizePuzzleElements(doc));
  }

  throw new Error(`Migrasi untuk schemaVersion ${raw.schemaVersion} belum didukung.`);
}

function normalizePuzzleElements(value: unknown): unknown {
  if (!value || typeof value !== 'object') return value;

  if (Array.isArray(value)) {
    return value.map(normalizePuzzleElements);
  }

  const record = value as Record<string, unknown>;
  const normalized: Record<string, unknown> = {};
  let legacySeed: unknown;

  if (record.type === 'puzzle' && record.params && typeof record.params === 'object' && !Array.isArray(record.params)) {
    const params = record.params as Record<string, unknown>;
    legacySeed = params.seed;
  }

  for (const [key, child] of Object.entries(record)) {
    if (record.type === 'puzzle' && (key === 'kind' || key === 'paramsSeed')) continue;
    if (key === 'params' && record.type === 'puzzle') {
      if (child && typeof child === 'object' && !Array.isArray(child)) {
        const params = { ...(child as Record<string, unknown>) };
        delete params.seed;
        normalized.params = normalizePuzzleElements(params);
        continue;
      }
    }
    normalized[key] = normalizePuzzleElements(child);
  }

  if (record.type === 'puzzle') {
    delete normalized.kind;
    if (typeof record.seed !== 'number' && typeof legacySeed === 'number') {
      normalized.seed = legacySeed;
    }
  }
  return normalized;
}
