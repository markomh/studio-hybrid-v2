import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from './documentStore';
import { createDocument } from '@studio-hybrid/core';

describe('F4-7 Batch Apply Store Action', () => {
  beforeEach(() => {
    const doc = createDocument('letter');
    useDocumentStore.setState({
      document: doc,
      past: [],
      future: [],
      activePageId: doc.pages[0].id,
      selection: [],
    });
  });

  it('applyBatch dengan 50 halaman menambah tepat 50 halaman, satu entri Undo', () => {
    const state = useDocumentStore.getState();
    const initialCount = state.document.pages.length;

    state.applyBatch({
      kind: 'maze',
      count: 50,
      curve: 'progressive',
      baseSeed: 123,
      insertAt: 'end',
    });

    const updated = useDocumentStore.getState();
    expect(updated.document.pages.length).toBe(initialCount + 50);
    expect(updated.past.length).toBe(1);
    expect(updated.past[0].label).toBe('batchGenerate');
  });

  it('Undo menghapus semuanya dan mengembalikan dokumen semula', () => {
    const initialDoc = useDocumentStore.getState().document;
    
    useDocumentStore.getState().applyBatch({
      kind: 'wordsearch',
      count: 10,
      curve: 'easy',
      baseSeed: 456,
      insertAt: 'end',
    });

    expect(useDocumentStore.getState().document.pages.length).toBe(initialDoc.pages.length + 10);

    useDocumentStore.getState().undo();
    
    const undone = useDocumentStore.getState();
    expect(undone.document.pages.length).toBe(initialDoc.pages.length);
    // Should be exactly same because of transaction
    expect(undone.document.pages).toEqual(initialDoc.pages);
  });

  it('Dokumen setelah batch hanya memuat params dan seed (tidak ada grid ganda)', () => {
    useDocumentStore.getState().applyBatch({
      kind: 'maze',
      count: 5,
      curve: 'easy',
      baseSeed: 789,
    });

    const doc = useDocumentStore.getState().document;
    const json = JSON.stringify(doc);
    
    // Pastikan tidak ada properti 'cells' atau 'grid' yang tersimpan di JSON elemen
    // (Penting: renderer labirin di core menghasilkan grid, tapi itu tidak boleh disimpan di Document)
    expect(json).not.toContain('"cells":');
    expect(json).not.toContain('"grid":');
  });
});
