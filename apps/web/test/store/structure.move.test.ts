import { enablePatches } from 'immer';
enablePatches();

import { beforeEach, describe, expect, it } from 'vitest';
import { createDocument, type Document, type PageRole } from '@studio-hybrid/core';
import { useDocumentStore } from '../../src/store/documentStore';

describe('F5-1f structure move', () => {
  beforeEach(() => {
    useDocumentStore.getState().setDocument(createDocument('letter'));
  });

  it('moves a page to a role at the end of that section with one Undo', () => {
    const store = useDocumentStore.getState();
    const doc = createDocument('letter');
    doc.pages = [
      { id: 'front', role: 'front_matter', elements: [] },
      { id: 'body-1', role: 'body', elements: [] },
      { id: 'body-2', role: 'body', elements: [] },
      { id: 'solution', role: 'solutions', elements: [] },
    ];
    store.setDocument(doc);
    const before = JSON.parse(JSON.stringify(useDocumentStore.getState().document)) as Document;
    const pastBefore = useDocumentStore.getState().past.length;

    useDocumentStore.getState().movePageToRole('body-1', 'solutions');

    const after = useDocumentStore.getState().document;
    expect(after.pages.find((page) => page.id === 'body-1')?.role).toBe('solutions');
    expect(after.pages.map((page) => page.id)).toEqual(['front', 'body-2', 'solution', 'body-1']);
    expect(useDocumentStore.getState().past).toHaveLength(pastBefore + 1);

    useDocumentStore.getState().undo();
    expect(useDocumentStore.getState().document).toEqual(before);
  });

  it('moves to the end of the document when the destination role does not exist', () => {
    const store = useDocumentStore.getState();
    const doc = createDocument('letter');
    doc.pages = [
      { id: 'front', role: 'front_matter', elements: [] },
      { id: 'body', role: 'body', elements: [] },
    ];
    store.setDocument(doc);

    useDocumentStore.getState().movePageToRole('front', 'appendix');

    expect(useDocumentStore.getState().document.pages.map((page) => page.id)).toEqual(['body', 'front']);
    expect(useDocumentStore.getState().document.pages[1].role).toBe('appendix');
  });

  it('rejects no-op moves without an extra history entry', () => {
    const store = useDocumentStore.getState();
    const doc = createDocument('letter');
    doc.pages = [{ id: 'body', role: 'body', elements: [] }];
    store.setDocument(doc);
    const pastBefore = useDocumentStore.getState().past.length;

    useDocumentStore.getState().movePageToRole('body', 'body' satisfies PageRole);

    expect(useDocumentStore.getState().past).toHaveLength(pastBefore);
  });
});
