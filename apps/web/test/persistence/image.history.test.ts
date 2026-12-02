import { enablePatches } from 'immer';
enablePatches();
import { beforeEach, describe, expect, it } from 'vitest';
import { createDocument, type ImageElement } from '@studio-hybrid/core';
import { useDocumentStore } from '../../src/store/documentStore';

describe('F5-1g image history', () => {
  beforeEach(() => useDocumentStore.getState().setDocument(createDocument('letter')));

  it('stores only assetId for a 2 MB image and keeps history patches under 4 KB', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;
    const image: ImageElement = {
      id: 'large-image', type: 'image', x: 10, y: 10, w: 100, h: 70,
      rotation: 0, opacity: 1, locked: false, hidden: false,
      source: { kind: 'asset', assetId: 'sha256-of-2mb-image' }, fit: 'contain',
    };

    store.addElement(pageId, image);
    const latest = useDocumentStore.getState().past.at(-1)!;
    const patchBytes = JSON.stringify(latest.patches);
    expect(patchBytes.length).toBeLessThan(4 * 1024);
    expect(patchBytes).not.toContain('data:image');
    expect(patchBytes).toContain('assetId');
  });
});
