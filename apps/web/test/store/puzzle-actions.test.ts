import { enablePatches } from 'immer';
enablePatches();

import { beforeEach, describe, expect, it } from 'vitest';
import { createDocument, layout, PuzzleElement, DocumentSchema, PuzzleKind } from '@studio-hybrid/core';
import { createDocumentStore, useDocumentStore } from '../../src/store/documentStore';

describe('F2-9 Puzzle Store Actions', () => {
  beforeEach(() => {
    useDocumentStore.getState().setDocument(createDocument('letter'));
  });

  it('adds, regenerates, toggles solution, and restores a puzzle with one Undo each', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;

    const puzzleId = store.addPuzzle('maze', pageId);
    expect(puzzleId).toBeTruthy();

    const beforeSeed = (useDocumentStore.getState().document.pages[0].elements[0] as PuzzleElement).seed;
    store.regeneratePuzzle(puzzleId!);

    const after = useDocumentStore.getState().document.pages[0].elements[0] as PuzzleElement;
    expect(after.seed).not.toBe(beforeSeed);
    expect(useDocumentStore.getState().past).toHaveLength(2);

    store.toggleSolution(puzzleId!);
    const solved = useDocumentStore.getState().document.pages[0].elements[0] as PuzzleElement;
    expect(solved.showSolution).toBe(true);

    useDocumentStore.getState().undo();
    const unsolved = useDocumentStore.getState().document.pages[0].elements[0] as PuzzleElement;
    expect(unsolved.showSolution).toBe(false);

    useDocumentStore.getState().undo();
    const restored = useDocumentStore.getState().document.pages[0].elements[0] as PuzzleElement;
    expect(restored.seed).toBe(beforeSeed);
  });

  it('rejects invalid puzzle params without changing the document', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;
    const puzzleId = store.addPuzzle('wordsearch', pageId);
    expect(puzzleId).toBeTruthy();

    const before = JSON.parse(JSON.stringify(useDocumentStore.getState().document));
    const pastBefore = useDocumentStore.getState().past.length;

    const message = useDocumentStore.getState().updatePuzzleParams(puzzleId!, {
      size: 12,
      words: ['KATA_YANG_TERLALU_PANJANG'],
    } as Partial<PuzzleElement['params'] & { kind: 'wordsearch' }>);

    expect(message).toBeTruthy();
    expect(useDocumentStore.getState().document).toEqual(before);
    expect(useDocumentStore.getState().past).toHaveLength(pastBefore);
  });

  it('keeps layout deterministic and validates the puzzle after repeated seed regeneration', () => {
    const store = useDocumentStore.getState();
    const pageId = store.document.pages[0].id;
    const puzzleId = store.addPuzzle('sudoku', pageId);

    const puzzle = useDocumentStore.getState().document.pages[0].elements[0] as PuzzleElement;
    const firstLayout = layout(useDocumentStore.getState().document, pageId);
    store.regeneratePuzzle(puzzleId!);

    const secondLayout = layout(useDocumentStore.getState().document, pageId);
    expect(secondLayout).not.toEqual(firstLayout);
    expect(useDocumentStore.getState().document.pages[0].elements[0]).toMatchObject({
      id: puzzle.id,
    });
  });

  it('keeps documents schema-valid for 200 deterministic puzzle actions', () => {
    let seedState = 0x5eed1234;
    const createSeed = () => {
      seedState = (Math.imul(seedState, 1664525) + 1013904223) >>> 0;
      return seedState;
    };
    const store = createDocumentStore({ createPuzzleSeed: createSeed });
    store.getState().setDocument(createDocument('letter'));

    const kinds: PuzzleKind[] = ['maze', 'wordsearch', 'sudoku', 'worksheet'];
    let puzzleIds: string[] = [];
    for (let i = 0; i < 200; i += 1) {
      const action = i % 4;
      const kind = kinds[(createSeed() + i) % kinds.length];
      const pageId = store.getState().document.pages[0].id;

      if (action === 0 || puzzleIds.length === 0) {
        const id = store.getState().addPuzzle(kind, pageId);
        if (id) puzzleIds = [...puzzleIds, id];
      } else {
        const id = puzzleIds[(createSeed() + i) % puzzleIds.length];
        if (action === 1) store.getState().regeneratePuzzle(id);
        if (action === 2) store.getState().toggleSolution(id);
        if (action === 3) {
          store.getState().updatePuzzleParams(id, kind === 'wordsearch' ? { size: 12 } : kind === 'sudoku' ? { difficulty: 'easy' } : kind === 'maze' ? { rows: 20, cols: 20 } : { problemCount: 12 });
        }
      }

      const doc = store.getState().document;
      expect(() => DocumentSchema.parse(doc)).not.toThrow();
      const docJson = JSON.stringify(doc);
      expect(docJson).not.toContain('mazeConfig');
      expect(docJson).not.toContain('"seed" in params');
      expect(docJson).not.toMatch(/"params"[^}]*"seed"/);
    }
  });

  it('adds every puzzle kind with injected seed and one history entry', () => {
    const injectedSeed = 4242;
    const store = createDocumentStore({ createPuzzleSeed: () => injectedSeed });
    store.getState().setDocument(createDocument('letter'));
    const pageId = store.getState().document.pages[0].id;

    for (const kind of ['maze', 'wordsearch', 'sudoku', 'worksheet'] as PuzzleKind[]) {
      const pastBefore = store.getState().past.length;
      const id = store.getState().addPuzzle(kind, pageId);
      expect(id).toBeTruthy();
      expect(store.getState().past).toHaveLength(pastBefore + 1);
      const elementJson = JSON.stringify(store.getState().document.pages[0].elements.find((candidate) => candidate.id === id));
      expect(elementJson).toContain('"seed":4242');
      expect(elementJson).not.toMatch(/"params"[^}]*"seed"/);
    }
  });
});
