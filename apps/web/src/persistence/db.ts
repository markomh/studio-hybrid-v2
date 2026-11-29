import Dexie, { Table } from 'dexie';
import { Document } from '@studio-hybrid/core';

export interface ProjectRecord {
  id: string;
  name: string;
  updatedAt: string;
  document: Document;
  deletedAt?: string;
}

export interface AssetRecord {
  id: string;
  blob: Blob;
  mime: string;
  bytes: number;
  sha256: string;
  widthPx?: number;
  heightPx?: number;
  createdAt: string;
}

export interface SettingRecord {
  key: string;
  value: unknown;
}

export type DbProject = Omit<ProjectRecord, 'document'> & { document: unknown };

export class StudioHybridDB extends Dexie {
  projects!: Table<DbProject, string>;
  assets!: Table<AssetRecord, string>;
  settings!: Table<SettingRecord, string>;

  constructor(dbName = 'studio_hybrid_db') {
    super(dbName);
    this.version(2).stores({
      projects: 'id, name, updatedAt, deletedAt',
      assets: 'id, mime, createdAt',
      settings: 'key',
    });
  }
}

export const db = new StudioHybridDB();
