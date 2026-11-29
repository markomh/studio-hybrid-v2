export type { ProjectRecord } from './db';
import { db, StudioHybridDB, ProjectRecord } from './db';
import { Document, DocumentSchema, createDocument, Element } from '@studio-hybrid/core';

export async function listProjects(customDb?: StudioHybridDB): Promise<ProjectRecord[]> {
  const database = customDb || db;
  const records = await database.projects.filter((p) => !p.deletedAt).toArray();
  // Sort descending by updatedAt (most recently modified first)
  records.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  return records as unknown as ProjectRecord[];
}

export async function listTrash(customDb?: StudioHybridDB): Promise<ProjectRecord[]> {
  const database = customDb || db;
  const records = await database.projects.filter((p) => !!p.deletedAt).toArray();
  // Sort descending by deletedAt
  records.sort((a, b) => {
    const timeA = a.deletedAt ? new Date(a.deletedAt).getTime() : 0;
    const timeB = b.deletedAt ? new Date(b.deletedAt).getTime() : 0;
    return timeB - timeA;
  });
  return records as unknown as ProjectRecord[];
}

export async function getProject(id: string, customDb?: StudioHybridDB): Promise<ProjectRecord | null> {
  const database = customDb || db;
  const record = await database.projects.get(id);
  if (!record) return null;
  return record as unknown as ProjectRecord;
}

export async function createProject(
  name: string,
  document: Document,
  customDb?: StudioHybridDB
): Promise<string> {
  const database = customDb || db;
  const id = document.id || crypto.randomUUID();
  const docWithName = {
    ...document,
    id,
    meta: {
      ...document.meta,
      name,
      updatedAt: new Date().toISOString(),
    },
  };
  const project: ProjectRecord = {
    id,
    name,
    updatedAt: new Date().toISOString(),
    document: docWithName,
  };
  await database.projects.add(project);
  return id;
}

export async function renameProject(
  id: string,
  name: string,
  customDb?: StudioHybridDB
): Promise<void> {
  const database = customDb || db;
  const existing = await database.projects.get(id);
  if (!existing) return;

  const now = new Date().toISOString();
  const updatedDoc = existing.document
    ? {
        ...(existing.document as Document),
        meta: {
          ...((existing.document as Document).meta),
          name,
          updatedAt: now,
        },
      }
    : existing.document;

  await database.projects.update(id, {
    name,
    updatedAt: now,
    document: updatedDoc,
  });
}

export async function trashProject(id: string, customDb?: StudioHybridDB): Promise<void> {
  const database = customDb || db;
  await database.projects.update(id, { deletedAt: new Date().toISOString() });
}

export async function restoreProject(id: string, customDb?: StudioHybridDB): Promise<void> {
  const database = customDb || db;
  await database.projects.update(id, { deletedAt: undefined });
}

export async function deleteProjectPermanently(id: string, customDb?: StudioHybridDB): Promise<void> {
  const database = customDb || db;
  await database.projects.delete(id);
}

export async function cleanupTrash(customDb?: StudioHybridDB): Promise<number> {
  const database = customDb || db;
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const trash = await listTrash(database);
  let cleanedCount = 0;
  for (const project of trash) {
    if (project.deletedAt && new Date(project.deletedAt).getTime() < thirtyDaysAgo.getTime()) {
      await database.projects.delete(project.id);
      cleanedCount++;
    }
  }
  return cleanedCount;
}

export async function duplicateProject(id: string, customDb?: StudioHybridDB): Promise<string> {
  const database = customDb || db;
  const project = (await database.projects.get(id)) as unknown as ProjectRecord | undefined;
  if (!project) throw new Error('Project not found');

  const newDocId = `doc-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const sourceDoc = project.document;

  // Clone document and assign fresh unique IDs to all pages and elements
  const newPages = sourceDoc.pages.map((p) => {
    const newPageId = `page-${crypto.randomUUID()}`;
    const newElements: Element[] = p.elements.map((el): Element => {
      if ('children' in el && Array.isArray((el as { children?: unknown }).children)) {
        const groupEl = el as unknown as { children: Element[] };
        return {
          ...el,
          id: `el-${crypto.randomUUID()}`,
          children: groupEl.children.map((ch: Element): Element => ({
            ...ch,
            id: `el-${crypto.randomUUID()}`,
          })),
        } as unknown as Element;
      }
      return {
        ...el,
        id: `el-${crypto.randomUUID()}`,
      } as Element;
    });
    return {
      ...p,
      id: newPageId,
      elements: newElements,
    };
  });

  const newCover = sourceDoc.cover
    ? {
        ...sourceDoc.cover,
        page: {
          ...sourceDoc.cover.page,
          id: `page-${crypto.randomUUID()}`,
          elements: sourceDoc.cover.page.elements.map((el): Element => ({
            ...el,
            id: `el-${crypto.randomUUID()}`,
          })),
        },
      }
    : undefined;

  const newDocument: Document = {
    ...sourceDoc,
    id: newDocId,
    meta: {
      ...sourceDoc.meta,
      name: `${sourceDoc.meta.name} (Copy)`,
      updatedAt: now,
    },
    pages: newPages,
    cover: newCover,
  };

  const newProject: ProjectRecord = {
    id: newDocId,
    name: `${project.name} (Copy)`,
    updatedAt: now,
    document: newDocument,
    deletedAt: undefined,
  };

  await database.projects.add(newProject);
  return newDocId;
}

export async function importProjectBackup(
  data: Blob | ArrayBuffer,
  customDb?: StudioHybridDB
): Promise<ProjectRecord> {
  const database = customDb || db;
  const JSZip = (await import('jszip')).default;
  let zip;
  try {
    zip = await JSZip.loadAsync(data);
  } catch (err) {
    throw new Error('Berkas rusak: tidak dapat membaca arsip zip.');
  }

  const docFile = zip.file('document.json');
  if (!docFile) {
    throw new Error('Berkas rusak: document.json tidak ditemukan.');
  }

  let parsed: unknown;
  try {
    const text = await docFile.async('text');
    parsed = JSON.parse(text);
  } catch (err) {
    throw new Error('Berkas rusak: format json tidak valid.');
  }

  let validatedDoc: Document;
  try {
    validatedDoc = DocumentSchema.parse(parsed);
  } catch (err) {
    throw new Error('Berkas rusak: skema dokumen tidak valid.');
  }

  // Check if ID clashes with existing project in DB
  let targetId = validatedDoc.id;
  const existing = await database.projects.get(targetId);
  if (existing) {
    // Generate new unique IDs to avoid overwriting existing project
    targetId = `doc-${crypto.randomUUID()}`;
    validatedDoc = {
      ...validatedDoc,
      id: targetId,
      meta: {
        ...validatedDoc.meta,
        updatedAt: new Date().toISOString(),
      },
    };
  }

  // Restore assets if present
  const assetsFolder = zip.folder('assets');
  if (assetsFolder) {
    const metaFiles = assetsFolder.file(/\.meta\.json$/);
    for (const metaFile of metaFiles) {
      try {
        const metaText = await metaFile.async('text');
        const meta = JSON.parse(metaText);
        const blobFile = assetsFolder.file(meta.id);
        if (blobFile) {
          const buffer = await blobFile.async('arraybuffer');
          const blob = new Blob([buffer], { type: meta.mime });
          await database.assets.put({
            ...meta,
            blob,
          });
        }
      } catch {
        // continue
      }
    }
  }

  const record: ProjectRecord = {
    id: targetId,
    name: validatedDoc.meta.name,
    updatedAt: new Date().toISOString(),
    document: validatedDoc,
  };

  await database.projects.put(record);
  return record;
}

export interface StorageQuotaInfo {
  usedBytes: number;
  quotaBytes: number;
  percent: number;
  isWarning: boolean;
}

export async function getStorageQuota(): Promise<StorageQuotaInfo> {
  if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
    try {
      const est = await navigator.storage.estimate();
      const usedBytes = est.usage || 0;
      const quotaBytes = est.quota || 0;
      const percent = quotaBytes > 0 ? (usedBytes / quotaBytes) * 100 : 0;
      return {
        usedBytes,
        quotaBytes,
        percent,
        isWarning: percent >= 80,
      };
    } catch {
      // Fallback
    }
  }
  return {
    usedBytes: 0,
    quotaBytes: 0,
    percent: 0,
    isWarning: false,
  };
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) {
    try {
      return await navigator.storage.persist();
    } catch {
      return false;
    }
  }
  return false;
}

export async function checkIsPersistentStorage(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persisted) {
    try {
      return await navigator.storage.persisted();
    } catch {
      return false;
    }
  }
  return false;
}

export async function loadLastProjectOrCreate(customDb?: StudioHybridDB): Promise<ProjectRecord> {
  const database = customDb || db;
  await cleanupTrash(database);

  const projects = await listProjects(database);
  if (projects.length > 0) {
    return projects[0];
  }

  const doc = createDocument('letter');
  const record: ProjectRecord = {
    id: doc.id,
    name: doc.meta.name,
    updatedAt: new Date().toISOString(),
    document: doc,
  };
  await database.projects.add(record);
  return record;
}
