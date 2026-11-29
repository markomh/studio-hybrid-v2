import { Document, DocumentSchema } from '@studio-hybrid/core';
import { db, StudioHybridDB } from './db';

export async function saveDocument(doc: Document, customDb?: StudioHybridDB): Promise<void> {
  // I-7: Validate document against Zod schema first.
  // If invalid, throws immediately and NEVER corrupts or overwrites existing data!
  const validated = DocumentSchema.parse(doc);

  const database = customDb || db;
  const now = new Date().toISOString();

  await database.projects.put({
    id: validated.id,
    name: validated.meta.name,
    updatedAt: now,
    document: validated,
  });
}

export async function loadDocument(id: string, customDb?: StudioHybridDB): Promise<Document | null> {
  const database = customDb || db;
  const record = await database.projects.get(id);
  if (!record) return null;

  // Validate loaded data
  return DocumentSchema.parse(record.document);
}


export { requestPersistentStorage } from './projects';
