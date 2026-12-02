import { create } from 'zustand';
import { produceWithPatches, applyPatches, produce, enablePatches, Patch } from 'immer';
import {
  Document,
  Element,
  Page,
  PageRole,
  createDocument,
  createGroup,
  ungroup,
  getElementDefinition,
  getSelectionBounds,
  GroupElement,
  PageBorder,
  applySolutionsSection,
  Numbering,
  preflight,
  PreflightResult,
  PreflightOptions,
  Issue,
  hashDocument,
  margins,
  getElementBounds,
  Cover,
  createDefaultCover,
  adjustCoverForSpine,
  coverGeometry,
  planBatch,
  BatchOptions,
  AlignDirection,
  AlignTarget,
  DistributeAxis,
  AlignableBox,
  AlignDelta,
  computeAlignDeltas,
  computeDistributeDeltas,
  resolveAlignReferenceRect,
  PointMm,
  PositionedBox,
  PuzzleElement,
  PuzzleKind,
  PuzzleParams,
  PuzzleElementSchema,
  getDefinition,
} from '@studio-hybrid/core';

function defaultCreatePuzzleSeed(): number {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return values[0] || 1;
}

function findPuzzleLocation(doc: Document, elementId: string): { pageId: string; element: PuzzleElement } | null {
  for (const page of doc.pages) {
    const element = page.elements.find((candidate) => candidate.id === elementId);
    if (element?.type === 'puzzle') return { pageId: page.id, element: element as PuzzleElement };
  }
  if (doc.cover?.page) {
    const element = doc.cover.page.elements.find((candidate) => candidate.id === elementId);
    if (element?.type === 'puzzle') return { pageId: doc.cover.page.id, element: element as PuzzleElement };
  }
  return null;
}

enablePatches();

export interface HistoryEntry {
  patches: Patch[];
  inversePatches: Patch[];
  label: string;
  selectionBefore?: string[];
  selectionAfter?: string[];
}

export type PreflightStatusType = 'idle' | 'checking' | 'ready' | 'issues' | 'stale';

export interface PreflightState {
  status: PreflightStatusType;
  result: PreflightResult | null;
  lastCheckedDocHash: string | null;
  isChecking: boolean;
}

export interface UIState {
  selection: string[];
  preflight: PreflightState;
  activeInspectorTab: 'properties' | 'preflight';
}

export interface DocumentState {
  document: Document;
  past: HistoryEntry[];
  future: HistoryEntry[];
  activePageId: string;

  // UI slice (F3-B3)
  ui: UIState;
  selection: string[];

  // Internal transaction batching state
  _isBatching?: boolean;
  _batchPatches?: Patch[];
  _batchInversePatches?: Patch[];

  // Actions
  setDocument: (doc: Document) => void;
  addElement: (pageId: string, element: Element) => void;
  updateElement: (pageId: string, elementId: string, updates: Partial<Element>) => void;
  addPuzzle: (kind: PuzzleKind, pageId: string) => string | null;
  regeneratePuzzle: (elementId: string) => void;
  toggleSolution: (elementId: string) => void;
  updatePuzzleParams: (elementId: string, partial: Partial<PuzzleParams>) => string | null;
  moveElement: (pageId: string, elementId: string, x: number, y: number) => void;
  deleteElement: (pageId: string, elementId: string) => void;
  toggleLock: (ids: string[] | string) => void;
  duplicateElement: (pageId: string, id: string) => string | null;
  reorderElement: (pageId: string, id: string, direction: 'front' | 'forward' | 'backward' | 'back') => void;
  groupElements: (pageId: string, ids: string[]) => void;
  ungroupElement: (pageId: string, id: string) => void;

  // Page Operations (F3-R3, F4-2)
  addPage: (role?: PageRole, afterPageId?: string) => string;
  duplicatePage: (pageId: string) => string;
  deletePage: (pageId: string) => void;
  movePage: (pageId: string, targetIndex: number) => void;
  movePageToRole: (pageId: string, role: PageRole) => void;
  setPageBorder: (pageId: string, border: PageBorder) => void;
  setAllPagesBorder: (border: PageBorder) => void;
  setPageNumbering: (pageId: string, numbering: Partial<Numbering>) => void;
  generateSolutionsSection: () => void;

  // Selection Actions (F3-B3)
  setSelection: (ids: string[], deepSelect?: boolean) => void;
  selectElement: (id: string, multi?: boolean, deepSelect?: boolean) => void;
  toggleSelection: (id: string, deepSelect?: boolean) => void;
  clearSelection: () => void;
  setActivePageId: (pageId: string) => void;
  moveSelectionBy: (pageId: string, deltaMm: { dx: number; dy: number }) => void;
  alignSelection: (pageId: string, direction: AlignDirection, target?: AlignTarget) => void;
  distributeSelection: (pageId: string, axis: DistributeAxis) => void;
  cycleSelection: (pageId: string, direction: 'next' | 'prev') => void;

  transaction: (label: string, fn: () => void) => void;
  undo: () => void;
  redo: () => void;

  // Cover Operations (F4-6)
  createCover: () => void;
  adjustCover: () => void;
  setCover: (cover?: Cover) => void;

  // Preflight Actions (F4-4)
  runPreflight: (options?: PreflightOptions) => PreflightResult;
  fixPreflightIssue: (issue: Issue) => void;
  setPreflightChecking: (isChecking: boolean) => void;
  setActiveInspectorTab: (tab: 'properties' | 'preflight') => void;
  applyBatch: (options: BatchOptions) => void;
  updatePageSetup: (updates: PageSetupUpdates) => void;
}

export interface PageSetupUpdates {
  trim?: {
    preset: 'letter' | 'a4' | '6x9' | '8.5x8.5' | 'custom';
    widthMm: number;
    heightMm: number;
  };
  bleedMm?: number;
  paper?: 'white' | 'cream' | 'color';
  margins?: {
    topMm: number;
    bottomMm: number;
    insideMm: number;
    outsideMm: number;
  };
}

const MAX_HISTORY = 100;

export const initialPreflightState: PreflightState = {
  status: 'idle',
  result: null,
  lastCheckedDocHash: null,
  isChecking: false,
};

const initialDoc = produce(createDocument('letter'), () => {});

function updateGroupAfterChildrenMove(group: GroupElement, deltaMap: Map<string, AlignDelta>): GroupElement {
  const rot = group.rotation || 0;
  const absoluteChildren = ungroup(group);

  const targetWorldBoxes: PositionedBox[] = [];
  const targetWorldCenters: PointMm[] = [];

  for (let i = 0; i < group.children.length; i++) {
    const child = group.children[i];
    const absChild = absoluteChildren[i];
    const delta = deltaMap.get(child.id);
    const dx = delta && !child.locked ? delta.dx : 0;
    const dy = delta && !child.locked ? delta.dy : 0;

    const targetBox = {
      x: absChild.x + dx,
      y: absChild.y + dy,
      w: absChild.w,
      h: absChild.h,
      rotation: 0,
    };
    targetWorldBoxes.push(targetBox);
    targetWorldCenters.push({
      x: targetBox.x + targetBox.w / 2,
      y: targetBox.y + targetBox.h / 2,
    });
  }

  const newGroupBounds = getSelectionBounds(targetWorldBoxes);
  if (!newGroupBounds) return group;

  const newGroup: GroupElement = {
    ...group,
    x: Number(newGroupBounds.x.toFixed(4)),
    y: Number(newGroupBounds.y.toFixed(4)),
    w: Number(newGroupBounds.w.toFixed(4)),
    h: Number(newGroupBounds.h.toFixed(4)),
    children: group.children.map((child, i) => {
      const targetCenter = targetWorldCenters[i];
      const gcx = newGroupBounds.x + newGroupBounds.w / 2;
      const gcy = newGroupBounds.y + newGroupBounds.h / 2;
      const tcx = targetCenter.x - gcx;
      const tcy = targetCenter.y - gcy;

      const rad = (-rot * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);

      const preRotDx = rot ? tcx * cos - tcy * sin : tcx;
      const preRotDy = rot ? tcx * sin + tcy * cos : tcy;

      const preRotLocalCx = preRotDx + newGroupBounds.w / 2;
      const preRotLocalCy = preRotDy + newGroupBounds.h / 2;

      return {
        ...child,
        x: Number((preRotLocalCx - child.w / 2).toFixed(4)),
        y: Number((preRotLocalCy - child.h / 2).toFixed(4)),
      };
    }),
  };

  return newGroup;
}

function getPageInDraft(draft: Document, pageId: string): Page | undefined {
  if (draft.cover && (draft.cover.page.id === pageId || pageId === 'cover')) {
    return draft.cover.page;
  }
  return draft.pages.find((p) => p.id === pageId);
}

function findElementInChildren(children: Element[], id: string): Element | undefined {
  for (const child of children) {
    if (child.id === id) return child;
    const def = getElementDefinition(child);
    if (def?.capabilities.isGroup && 'children' in child && Array.isArray((child as GroupElement).children)) {
      const found = findElementInChildren((child as GroupElement).children, id);
      if (found) return found;
    }
  }
  return undefined;
}

function findParentGroup(doc: Document, id: string): GroupElement | undefined {
  if (!id) return undefined;
  const pagesToSearch = doc.cover ? [...doc.pages, doc.cover.page] : doc.pages;
  for (const page of pagesToSearch) {
    for (const el of page.elements) {
      const def = getElementDefinition(el);
      if (def?.capabilities.isGroup && 'children' in el && Array.isArray((el as GroupElement).children)) {
        const found = findElementInChildren((el as GroupElement).children, id);
        if (found) {
          return el as GroupElement;
        }
      }
    }
  }
  return undefined;
}

function findElementInDocument(doc: Document, id: string): Element | undefined {
  if (!id) return undefined;
  if (doc.cover?.page) {
    const foundInCover = findElementInChildren(doc.cover.page.elements, id);
    if (foundInCover) return foundInCover;
  }
  for (const page of doc.pages) {
    const found = findElementInChildren(page.elements, id);
    if (found) return found;
  }
  return undefined;
}

function sanitizeSelectionForDoc(
  doc: Document,
  ids: ReadonlyArray<string | null | undefined>,
  deepSelect = false
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const id of ids) {
    if (typeof id !== 'string' || id.length === 0) continue;
    let targetId = id;
    if (!deepSelect) {
      const parentGroup = findParentGroup(doc, id);
      if (parentGroup) {
        targetId = parentGroup.id;
      }
    }
    if (seen.has(targetId)) continue;
    if (findElementInDocument(doc, targetId)) {
      seen.add(targetId);
      result.push(targetId);
    }
  }
  return result;
}

export interface DocumentStoreOptions {
  createPuzzleSeed?: () => number;
}

export function createDocumentStore(options: DocumentStoreOptions = {}) {
  const createPuzzleSeed = options.createPuzzleSeed ?? defaultCreatePuzzleSeed;

  return create<DocumentState>((rawSet, get) => {
    const set: typeof rawSet = (partial, replace) => {
      (rawSet as (fn: (s: DocumentState) => Partial<DocumentState>, rep?: boolean) => void)((state) => {
        const next =
          typeof partial === 'function'
            ? (partial as (s: DocumentState) => Partial<DocumentState>)(state)
            : partial;

        if (next.document && next.document !== state.document) {
          const nextDoc = next.document;
          const currentUi = next.ui || state.ui;
          if (
            currentUi.preflight.lastCheckedDocHash &&
            currentUi.preflight.lastCheckedDocHash !== hashDocument(nextDoc)
          ) {
            if (currentUi.preflight.status !== 'stale' && currentUi.preflight.status !== 'checking') {
              return {
                ...next,
                ui: {
                  ...currentUi,
                  preflight: {
                    ...currentUi.preflight,
                    status: 'stale',
                  },
                },
              };
            }
          }
        }
        return next;
      }, replace);
    };

    return {
      document: initialDoc,
      past: [],
      future: [],
      activePageId: initialDoc.pages[0]?.id || '',
      ui: {
        selection: [],
        preflight: initialPreflightState,
        activeInspectorTab: 'properties',
      },
      selection: [],

      setDocument: (doc) => {
        set({
          document: produce(doc, () => {}),
          past: [],
          future: [],
          activePageId: doc.pages[0]?.id || '',
          ui: {
            selection: [],
            preflight: initialPreflightState,
            activeInspectorTab: 'properties',
          },
          selection: [],
        });
      },

      addElement: (pageId, element) => {
        const currentState = get();
        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const page = getPageInDraft(draft, pageId);
            if (page) page.elements.push(element);
          }
        ) as [Document, Patch[], Patch[]];

        if (currentState._isBatching) {
          set({ document: nextDoc, _batchPatches: [...(currentState._batchPatches || []), ...patches], _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])] });
        } else {
          set((state) => ({ document: nextDoc, past: [...state.past, { patches, inversePatches, label: 'addElement' }].slice(-MAX_HISTORY), future: [] }));
        }
      },

      updateElement: (pageId, elementId, updates) => {
        const currentState = get();
        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const page = getPageInDraft(draft, pageId);
            if (page) {
              const element = page.elements.find((candidate) => candidate.id === elementId);
              if (element) Object.assign(element, updates);
            }
          }
        ) as [Document, Patch[], Patch[]];

        if (patches.length === 0) return;

        if (currentState._isBatching) {
          set({
            document: nextDoc,
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          });
        } else {
          set((state) => ({
            document: nextDoc,
            past: [...state.past, { patches, inversePatches, label: 'updateElement' }].slice(-MAX_HISTORY),
            future: [],
          }));
        }
      },

      addPuzzle: (kind, pageId) => {
        const currentState = get();
        const pageIndex = currentState.document.pages.findIndex((page) => page.id === pageId);
        const def = getDefinition(kind);
        if (!def) return null;

        const ctx = {
          pageWidthMm: currentState.document.meta.trim.widthMm,
          pageHeightMm: currentState.document.meta.trim.heightMm,
          margins: pageIndex >= 0
            ? margins(currentState.document, pageIndex)
            : { topMm: currentState.document.meta.margins.topMm, bottomMm: currentState.document.meta.margins.bottomMm, leftMm: currentState.document.meta.margins.insideMm, rightMm: currentState.document.meta.margins.outsideMm },
        };

        const created = def.createDefault(ctx) as PuzzleElement;
        const puzzle: PuzzleElement = { ...created, id: crypto.randomUUID(), seed: createPuzzleSeed(), showSolution: false };

        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const page = getPageInDraft(draft, pageId);
            if (page) page.elements.push(puzzle);
          }
        ) as [Document, Patch[], Patch[]];

        if (patches.length === 0) return null;
        set((state) => ({
          document: nextDoc,
          past: [...state.past, { patches, inversePatches, label: 'addPuzzle' }].slice(-MAX_HISTORY),
          future: [],
        }));
        return puzzle.id;
      },

      regeneratePuzzle: (elementId) => {
        const currentState = get();
        const location = findPuzzleLocation(currentState.document, elementId);
        if (!location) return;

        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const page = getPageInDraft(draft, location.pageId);
            const element = page?.elements.find((candidate) => candidate.id === elementId);
            if (element?.type === 'puzzle') {
              const puzzle = element as PuzzleElement;
              puzzle.seed = createPuzzleSeed();
            }
          }
        ) as [Document, Patch[], Patch[]];

        if (patches.length === 0) return;
        set((state) => ({
          document: nextDoc,
          past: [...state.past, { patches, inversePatches, label: 'regeneratePuzzle' }].slice(-MAX_HISTORY),
          future: [],
        }));
      },

      toggleSolution: (elementId) => {
        const currentState = get();
        const location = findPuzzleLocation(currentState.document, elementId);
        if (!location) return;

        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const page = getPageInDraft(draft, location.pageId);
            const element = page?.elements.find((candidate) => candidate.id === elementId);
            if (element?.type === 'puzzle') {
              const puzzle = element as PuzzleElement;
              puzzle.showSolution = !puzzle.showSolution;
            }
          }
        ) as [Document, Patch[], Patch[]];

        if (patches.length === 0) return;
        set((state) => ({
          document: nextDoc,
          past: [...state.past, { patches, inversePatches, label: 'toggleSolution' }].slice(-MAX_HISTORY),
          future: [],
        }));
      },

      updatePuzzleParams: (elementId, partial) => {
        const currentState = get();
        const location = findPuzzleLocation(currentState.document, elementId);
        if (!location || !location.element.params) return 'Elemen puzzle tidak memiliki parameter.';

        const kind = location.element.params.kind;
        const merged = { ...location.element.params, ...partial, kind } as PuzzleParams;

        let nextPuzzle: PuzzleElement;
        try {
          nextPuzzle = PuzzleElementSchema.parse({ ...location.element, params: merged, seed: location.element.seed ?? createPuzzleSeed() });
        } catch (error) {
          return error instanceof Error ? error.message : 'Parameter puzzle tidak valid.';
        }

        const definition = getDefinition(kind);
        if (definition) {
          for (const field of definition.propertySchema) {
            const fieldValue = (nextPuzzle.params as unknown as Record<string, unknown>)[field.key];
            const message = field.validate?.(fieldValue, nextPuzzle);
            if (message) return message;
          }
        }

        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const page = getPageInDraft(draft, location.pageId);
            const element = page?.elements.find((candidate) => candidate.id === elementId);
            if (element?.type === 'puzzle') {
              const puzzle = element as PuzzleElement;
              puzzle.params = nextPuzzle.params;
            }
          }
        ) as [Document, Patch[], Patch[]];

        if (patches.length === 0) return null;
        set((state) => ({
          document: nextDoc,
          past: [...state.past, { patches, inversePatches, label: 'updatePuzzleParams' }].slice(-MAX_HISTORY),
          future: [],
        }));
        return null;
      },

      moveElement: (pageId, elementId, x, y) => {
        const currentState = get();
        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const page = getPageInDraft(draft, pageId);
            if (page) {
              const el = page.elements.find((e) => e.id === elementId);
              if (el) {
                el.x = x;
                el.y = y;
              }
            }
          }
        ) as [Document, Patch[], Patch[]];

        if (currentState._isBatching) {
          set({
            document: nextDoc,
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          });
        } else {
          set((state) => ({
            document: nextDoc,
            past: [...state.past, { patches, inversePatches, label: 'moveElement' }].slice(-MAX_HISTORY),
            future: [],
          }));
        }
      },

      deleteElement: (pageId, elementId) => {
        const currentState = get();
        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const page = getPageInDraft(draft, pageId);
            if (page) {
              page.elements = page.elements.filter((e) => e.id !== elementId);
            }
          }
        ) as [Document, Patch[], Patch[]];

        const nextSelection = sanitizeSelectionForDoc(
          nextDoc,
          currentState.selection.filter((id) => id !== elementId)
        );

        if (currentState._isBatching) {
          set({
            document: nextDoc,
            ui: { ...currentState.ui, selection: nextSelection },
            selection: nextSelection,
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          });
        } else {
          set((state) => ({
            document: nextDoc,
            ui: { ...state.ui, selection: nextSelection },
            selection: nextSelection,
            past: [...state.past, { patches, inversePatches, label: 'deleteElement' }].slice(-MAX_HISTORY),
            future: [],
          }));
        }
      },

      toggleLock: (ids) => {
        const currentState = get();
        const idArray = Array.isArray(ids) ? ids : [ids];
        if (idArray.length === 0) return;

        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            for (const page of draft.pages) {
              for (const el of page.elements) {
                if (idArray.includes(el.id)) {
                  el.locked = !el.locked;
                }
              }
            }
          }
        ) as [Document, Patch[], Patch[]];

        if (patches.length === 0) return;

        if (currentState._isBatching) {
          set({
            document: nextDoc,
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          });
        } else {
          set((state) => ({
            document: nextDoc,
            past: [...state.past, { patches, inversePatches, label: 'toggleLock' }].slice(-MAX_HISTORY),
            future: [],
          }));
        }
      },

      duplicateElement: (pageId, id) => {
        const currentState = get();
        const targetPage = currentState.document.pages.find((p) => p.id === pageId);
        if (!targetPage) return null;

        const targetEl = targetPage.elements.find((e) => e.id === id);
        if (!targetEl) return null;

        const newElementId = crypto.randomUUID();

        const cloneElement = (el: Element): Element => {
          const cloned = JSON.parse(JSON.stringify(el)) as Element;
          cloned.id = newElementId;
          cloned.x = el.x + 5;
          cloned.y = el.y + 5;
          if ('children' in cloned && Array.isArray((cloned as unknown as { children: Element[] }).children)) {
            (cloned as unknown as { children: Element[] }).children = (
              cloned as unknown as { children: Element[] }
            ).children.map((child) => ({
              ...child,
              id: crypto.randomUUID(),
            }));
          }
          return cloned;
        };

        const duplicated = cloneElement(targetEl);

        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const page = draft.pages.find((p) => p.id === pageId);
            if (page) {
              const idx = page.elements.findIndex((e) => e.id === id);
              if (idx !== -1) {
                page.elements.splice(idx + 1, 0, duplicated);
              } else {
                page.elements.push(duplicated);
              }
            }
          }
        ) as [Document, Patch[], Patch[]];

        if (currentState._isBatching) {
          set({
            document: nextDoc,
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          });
        } else {
          set((state) => ({
            document: nextDoc,
            past: [...state.past, { patches, inversePatches, label: 'duplicateElement' }].slice(-MAX_HISTORY),
            future: [],
          }));
        }

        return newElementId;
      },

      reorderElement: (pageId, id, direction) => {
        const currentState = get();
        const page = currentState.document.pages.find((p) => p.id === pageId);
        if (!page) return;

        const idx = page.elements.findIndex((e) => e.id === id);
        if (idx === -1) return;

        if (direction === 'back' || direction === 'backward') {
          if (idx === 0) return;
        }
        if (direction === 'front' || direction === 'forward') {
          if (idx === page.elements.length - 1) return;
        }

        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const draftPage = draft.pages.find((p) => p.id === pageId);
            if (!draftPage) return;

            const currentIdx = draftPage.elements.findIndex((e) => e.id === id);
            if (currentIdx === -1) return;

            if (direction === 'front') {
              const [el] = draftPage.elements.splice(currentIdx, 1);
              draftPage.elements.push(el);
            } else if (direction === 'back') {
              const [el] = draftPage.elements.splice(currentIdx, 1);
              draftPage.elements.unshift(el);
            } else if (direction === 'forward') {
              if (currentIdx < draftPage.elements.length - 1) {
                const [el] = draftPage.elements.splice(currentIdx, 1);
                draftPage.elements.splice(currentIdx + 1, 0, el);
              }
            } else if (direction === 'backward') {
              if (currentIdx > 0) {
                const [el] = draftPage.elements.splice(currentIdx, 1);
                draftPage.elements.splice(currentIdx - 1, 0, el);
              }
            }
          }
        ) as [Document, Patch[], Patch[]];

        if (patches.length === 0) return;

        if (currentState._isBatching) {
          set({
            document: nextDoc,
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          });
        } else {
          set((state) => ({
            document: nextDoc,
            past: [...state.past, { patches, inversePatches, label: 'reorderElement' }].slice(-MAX_HISTORY),
            future: [],
          }));
        }
      },

      groupElements: (pageId, ids) => {
        const currentState = get();
        const uniqueIds = Array.from(
          new Set(ids.filter((id): id is string => typeof id === 'string' && id.length > 0))
        );
        if (uniqueIds.length < 2) return;

        const candidateGroupId = crypto.randomUUID();
        const selectionBefore = [...currentState.selection];

        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const page = getPageInDraft(draft, pageId);
            if (!page) return;

            const elementsToGroup = page.elements.filter((el) => uniqueIds.includes(el.id));
            if (elementsToGroup.length < 2) return;

            // Validation: No locked elements, no nested groups
            if (
              elementsToGroup.some((el) => {
                const def = getElementDefinition(el);
                return el.locked || (def && def.capabilities.isGroup);
              })
            ) {
              return;
            }

            // Find topmost index among valid elements to group
            let maxIdx = -1;
            for (const el of elementsToGroup) {
              const idx = page.elements.findIndex((e) => e.id === el.id);
              if (idx > maxIdx) maxIdx = idx;
            }

            const group = createGroup(elementsToGroup, candidateGroupId);

            // Remove children and insert group at topmost grouped z-index
            const groupedIdSet = new Set(elementsToGroup.map((e) => e.id));
            page.elements = page.elements.filter((e) => !groupedIdSet.has(e.id));
            const insertIdx = Math.min(maxIdx - (elementsToGroup.length - 1), page.elements.length);
            const finalInsertIdx = Math.max(0, insertIdx);
            page.elements.splice(finalInsertIdx, 0, group);
          }
        ) as [Document, Patch[], Patch[]];

        if (patches.length === 0) return;

        const targetPage = getPageInDraft(nextDoc, pageId);
        const createdGroup = targetPage?.elements.find((el) => el.id === candidateGroupId);
        const nextSelection = createdGroup
          ? sanitizeSelectionForDoc(nextDoc, [createdGroup.id])
          : sanitizeSelectionForDoc(nextDoc, currentState.selection);

        if (currentState._isBatching) {
          set((state) => ({
            document: nextDoc,
            selection: nextSelection,
            ui: { ...state.ui, selection: nextSelection },
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          }));
        } else {
          set((state) => ({
            document: nextDoc,
            selection: nextSelection,
            ui: { ...state.ui, selection: nextSelection },
            past: [
              ...state.past,
              {
                patches,
                inversePatches,
                label: 'groupElements',
                selectionBefore,
                selectionAfter: nextSelection,
              },
            ].slice(-MAX_HISTORY),
            future: [],
          }));
        }
      },

      ungroupElement: (pageId, id) => {
        const currentState = get();
        if (!id) return;
        const selectionBefore = [...currentState.selection];

        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const page = getPageInDraft(draft, pageId);
            if (!page) return;

            const idx = page.elements.findIndex((e) => {
              const def = getElementDefinition(e);
              return e.id === id && def && def.capabilities.isGroup;
            });
            if (idx === -1) return;

            const group = page.elements[idx] as GroupElement;
            if (group.locked) return;

            const children = ungroup(group);

            // Replace group with its absolute children
            page.elements.splice(idx, 1, ...children);
          }
        ) as [Document, Patch[], Patch[]];

        if (patches.length === 0) return;

        // Select all children after ungroup, verified against nextDoc
        const groupInPrev = getPageInDraft(currentState.document, pageId)?.elements.find(
          (e) => e.id === id
        ) as GroupElement | undefined;
        const childrenIds = sanitizeSelectionForDoc(
          nextDoc,
          groupInPrev?.children.map((c: Element) => c.id) || []
        );

        if (currentState._isBatching) {
          set((state) => ({
            document: nextDoc,
            selection: childrenIds,
            ui: { ...state.ui, selection: childrenIds },
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          }));
        } else {
          set((state) => ({
            document: nextDoc,
            selection: childrenIds,
            ui: { ...state.ui, selection: childrenIds },
            past: [
              ...state.past,
              {
                patches,
                inversePatches,
                label: 'ungroupElement',
                selectionBefore,
                selectionAfter: childrenIds,
              },
            ].slice(-MAX_HISTORY),
            future: [],
          }));
        }
      },

      addPage: (role = 'body', afterPageId) => {
        const currentState = get();
        const newPageId = crypto.randomUUID();
        const newPage: Page = {
          id: newPageId,
          role,
          elements: [],
        };

        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            if (afterPageId) {
              const idx = draft.pages.findIndex((p) => p.id === afterPageId);
              if (idx !== -1) {
                draft.pages.splice(idx + 1, 0, newPage);
                return;
              }
            }
            draft.pages.push(newPage);
          }
        ) as [Document, Patch[], Patch[]];

        if (currentState._isBatching) {
          set({
            document: nextDoc,
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          });
        } else {
          set((state) => ({
            document: nextDoc,
            past: [...state.past, { patches, inversePatches, label: 'addPage' }].slice(-MAX_HISTORY),
            future: [],
          }));
        }

        return newPageId;
      },

      duplicatePage: (pageId) => {
        const currentState = get();
        const targetPage = currentState.document.pages.find((p) => p.id === pageId);
        if (!targetPage) return '';

        const newPageId = crypto.randomUUID();
        const duplicatedElements: Element[] = targetPage.elements.map((el) => ({
          ...el,
          id: crypto.randomUUID(),
        }));

        const duplicatedPage: Page = {
          ...targetPage,
          id: newPageId,
          elements: duplicatedElements,
        };

        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const idx = draft.pages.findIndex((p) => p.id === pageId);
            if (idx !== -1) {
              draft.pages.splice(idx + 1, 0, duplicatedPage);
            } else {
              draft.pages.push(duplicatedPage);
            }
          }
        ) as [Document, Patch[], Patch[]];

        if (currentState._isBatching) {
          set({
            document: nextDoc,
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          });
        } else {
          set((state) => ({
            document: nextDoc,
            past: [...state.past, { patches, inversePatches, label: 'duplicatePage' }].slice(-MAX_HISTORY),
            future: [],
          }));
        }

        return newPageId;
      },

      deletePage: (pageId) => {
        const currentState = get();
        if (currentState.document.pages.length <= 1) {
          // Must maintain at least 1 page
          return;
        }

        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            draft.pages = draft.pages.filter((p) => p.id !== pageId);
          }
        ) as [Document, Patch[], Patch[]];

        if (currentState._isBatching) {
          set({
            document: nextDoc,
            ui: { ...currentState.ui, selection: [] },
            selection: [],
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          });
        } else {
          set((state) => ({
            document: nextDoc,
            ui: { ...state.ui, selection: [] },
            selection: [],
            past: [...state.past, { patches, inversePatches, label: 'deletePage' }].slice(-MAX_HISTORY),
            future: [],
          }));
        }
      },

      movePage: (pageId, targetIndex) => {
        const currentState = get();
        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const fromIdx = draft.pages.findIndex((p) => p.id === pageId);
            if (fromIdx !== -1 && targetIndex >= 0 && targetIndex < draft.pages.length) {
              const [movedPage] = draft.pages.splice(fromIdx, 1);
              draft.pages.splice(targetIndex, 0, movedPage);
            }
          }
        ) as [Document, Patch[], Patch[]];

        if (currentState._isBatching) {
          set({
            document: nextDoc,
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          });
        } else {
          set((state) => ({
            document: nextDoc,
            past: [...state.past, { patches, inversePatches, label: 'movePage' }].slice(-MAX_HISTORY),
            future: [],
          }));
        }
      },

      movePageToRole: (pageId, role) => {
        const currentState = get();
        const originalPage = currentState.document.pages.find((page) => page.id === pageId);
        if (!originalPage || originalPage.role === role) return;

        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const fromIdx = draft.pages.findIndex((page) => page.id === pageId);
            if (fromIdx === -1) return;

            const [movedPage] = draft.pages.splice(fromIdx, 1);
            movedPage.role = role;

            let lastTargetIndex = -1;
            for (let index = 0; index < draft.pages.length; index += 1) {
              if (draft.pages[index].role === role) lastTargetIndex = index;
            }

            if (lastTargetIndex >= 0) {
              draft.pages.splice(lastTargetIndex + 1, 0, movedPage);
            } else {
              draft.pages.push(movedPage);
            }
          }
        ) as [Document, Patch[], Patch[]];

        set((state) => ({
          document: nextDoc,
          past: [...state.past, { patches, inversePatches, label: 'movePageToRole' }].slice(-MAX_HISTORY),
          future: [],
        }));
      },

      setPageBorder: (pageId, border) => {
        const currentState = get();
        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const page = draft.pages.find((p) => p.id === pageId);
            if (page) {
              page.border = border;
            }
          }
        ) as [Document, Patch[], Patch[]];

        if (currentState._isBatching) {
          set({
            document: nextDoc,
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          });
        } else {
          set((state) => ({
            document: nextDoc,
            past: [...state.past, { patches, inversePatches, label: 'setPageBorder' }].slice(-MAX_HISTORY),
            future: [],
          }));
        }
      },

      setAllPagesBorder: (border) => {
        const currentState = get();
        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            for (const page of draft.pages) {
              page.border = border;
            }
          }
        ) as [Document, Patch[], Patch[]];

        if (currentState._isBatching) {
          set({
            document: nextDoc,
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          });
        } else {
          set((state) => ({
            document: nextDoc,
            past: [...state.past, { patches, inversePatches, label: 'setAllPagesBorder' }].slice(-MAX_HISTORY),
            future: [],
          }));
        }
      },

      setPageNumbering: (pageId, numbering) => {
        const currentState = get();
        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const page = draft.pages.find((p) => p.id === pageId);
            if (page) {
              page.numbering = {
                ...(page.numbering || { style: 'arabic' }),
                ...numbering,
              };
            }
          }
        ) as [Document, Patch[], Patch[]];

        if (currentState._isBatching) {
          set({
            document: nextDoc,
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          });
        } else {
          set((state) => ({
            document: nextDoc,
            past: [...state.past, { patches, inversePatches, label: 'setPageNumbering' }].slice(-MAX_HISTORY),
            future: [],
          }));
        }
      },

      generateSolutionsSection: () => {
        const currentState = get();
        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const updated = applySolutionsSection(draft);
            draft.pages = updated.pages;
            draft.meta = updated.meta;
          }
        ) as [Document, Patch[], Patch[]];

        if (patches.length === 0) return;

        if (currentState._isBatching) {
          set({
            document: nextDoc,
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          });
        } else {
          set((state) => ({
            document: nextDoc,
            past: [...state.past, { patches, inversePatches, label: 'generateSolutionsSection' }].slice(-MAX_HISTORY),
            future: [],
          }));
        }
      },

      createCover: () => {
        const currentState = get();
        const result = createDefaultCover(currentState.document);
        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            draft.cover = result.cover;
          }
        ) as [Document, Patch[], Patch[]];

        set((state) => ({
          document: nextDoc,
          activePageId: result.cover.page.id,
          past: [...state.past, { patches, inversePatches, label: 'createCover' }].slice(-MAX_HISTORY),
          future: [],
        }));
      },

      adjustCover: () => {
        const currentState = get();
        if (!currentState.document.cover) return;
        const adjusted = adjustCoverForSpine(currentState.document);
        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            draft.cover = adjusted.cover;
          }
        ) as [Document, Patch[], Patch[]];

        if (patches.length === 0) return;

        set((state) => ({
          document: nextDoc,
          past: [...state.past, { patches, inversePatches, label: 'adjustCover' }].slice(-MAX_HISTORY),
          future: [],
        }));
      },

      setCover: (cover) => {
        const currentState = get();
        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            draft.cover = cover;
          }
        ) as [Document, Patch[], Patch[]];

        set((state) => ({
          document: nextDoc,
          past: [...state.past, { patches, inversePatches, label: 'setCover' }].slice(-MAX_HISTORY),
          future: [],
        }));
      },

      setActivePageId: (pageId) => {
        set((state) => ({
          activePageId: pageId,
          ui: { ...state.ui, selection: [] },
          selection: [],
        }));
      },

      setSelection: (ids, deepSelect = false) => {
        set((state) => {
          const next = sanitizeSelectionForDoc(state.document, ids, deepSelect);
          return {
            ui: { ...state.ui, selection: next },
            selection: next,
          };
        });
      },

      selectElement: (id, multi = false, deepSelect = false) => {
        set((state) => {
          const resolvedId = !deepSelect && id ? (findParentGroup(state.document, id)?.id || id) : id;
          if (!resolvedId || !findElementInDocument(state.document, resolvedId)) {
            const fallback = multi ? sanitizeSelectionForDoc(state.document, state.selection, deepSelect) : [];
            return {
              ui: { ...state.ui, selection: fallback },
              selection: fallback,
            };
          }
          let next: string[];
          if (multi) {
            if (state.selection.includes(resolvedId)) {
              next = state.selection.filter((i) => i !== resolvedId);
            } else {
              next = [...state.selection, resolvedId];
            }
          } else {
            next = [resolvedId];
          }
          const sanitized = sanitizeSelectionForDoc(state.document, next, deepSelect);
          return {
            ui: { ...state.ui, selection: sanitized },
            selection: sanitized,
          };
        });
      },

      toggleSelection: (id, deepSelect = false) => {
        set((state) => {
          const resolvedId = !deepSelect && id ? (findParentGroup(state.document, id)?.id || id) : id;
          if (!resolvedId || !findElementInDocument(state.document, resolvedId)) {
            const fallback = sanitizeSelectionForDoc(state.document, state.selection, deepSelect);
            return {
              ui: { ...state.ui, selection: fallback },
              selection: fallback,
            };
          }
          const next = state.selection.includes(resolvedId)
            ? state.selection.filter((i) => i !== resolvedId)
            : [...state.selection, resolvedId];
          const sanitized = sanitizeSelectionForDoc(state.document, next, deepSelect);
          return {
            ui: { ...state.ui, selection: sanitized },
            selection: sanitized,
          };
        });
      },

      clearSelection: () => {
        set((state) => ({
          ui: { ...state.ui, selection: [] },
          selection: [],
        }));
      },

      moveSelectionBy: (pageId, deltaMm) => {
        if (deltaMm.dx === 0 && deltaMm.dy === 0) return;
        const currentState = get();
        const page = getPageInDraft(currentState.document, pageId);
        if (!page) return;

        const selectedIds = currentState.selection;

        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const draftPage = getPageInDraft(draft, pageId);
            if (!draftPage) return;

            const groupsToUpdate = new Set<string>();

            // 1. Move direct elements and identify groups that have children moving
            for (const el of draftPage.elements) {
              if (selectedIds.includes(el.id) && !el.locked) {
                el.x = Number((el.x + deltaMm.dx).toFixed(4));
                el.y = Number((el.y + deltaMm.dy).toFixed(4));
              }

              const def = getElementDefinition(el);
              if (def && def.capabilities.isGroup && 'children' in el) {
                const group = el as GroupElement;
                let childMoved = false;
                for (const child of group.children) {
                  if (selectedIds.includes(child.id) && !child.locked) {
                    child.x = Number((child.x + deltaMm.dx).toFixed(4));
                    child.y = Number((child.y + deltaMm.dy).toFixed(4));
                    childMoved = true;
                  }
                }
                if (childMoved) {
                  groupsToUpdate.add(group.id);
                }
              }
            }

            // 2. Update group bounds for groups with moved children (deep selection move)
            if (groupsToUpdate.size > 0) {
              for (const groupId of groupsToUpdate) {
                const group = draftPage.elements.find(e => e.id === groupId) as GroupElement | undefined;
                if (group) {
                  const oldBounds = { x: group.x, y: group.y, w: group.w, h: group.h };
                  const newLocalBounds = getSelectionBounds(group.children);
                  if (newLocalBounds) {
                    // Update world coordinates of group
                    group.x = Number((oldBounds.x + newLocalBounds.x).toFixed(4));
                    group.y = Number((oldBounds.y + newLocalBounds.y).toFixed(4));
                    group.w = Number(newLocalBounds.w.toFixed(4));
                    group.h = Number(newLocalBounds.h.toFixed(4));

                    // Re-normalize children relative to NEW group top-left
                    for (const child of group.children) {
                      child.x = Number((child.x - newLocalBounds.x).toFixed(4));
                      child.y = Number((child.y - newLocalBounds.y).toFixed(4));
                    }
                  }
                }
              }
            }
          }
        ) as [Document, Patch[], Patch[]];

        if (patches.length === 0) return;

        if (currentState._isBatching) {
          set({
            document: nextDoc,
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          });
        } else {
          set((state) => ({
            document: nextDoc,
            past: [...state.past, { patches, inversePatches, label: 'moveSelection' }].slice(-MAX_HISTORY),
            future: [],
          }));
        }
      },

      alignSelection: (pageId, direction, target) => {
        const currentState = get();
        const selectedIds = currentState.selection;
        if (selectedIds.length === 0) return;

        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const draftPage = getPageInDraft(draft, pageId);
            if (!draftPage) return;

            const isCoverPage = Boolean(draft.cover && (draft.cover.page.id === pageId || pageId === 'cover'));
            const pageIndex = draft.pages.findIndex((p) => p.id === pageId);
            const coverGeom = isCoverPage && draft.cover ? coverGeometry(draft.meta, draft.pages.length) : null;
            const pageW = coverGeom ? coverGeom.wrapTrimWidthMm : draft.meta.trim.widthMm;
            const pageH = coverGeom ? coverGeom.trimHeightMm : draft.meta.trim.heightMm;
            const pageRect = { x: 0, y: 0, w: pageW, h: pageH };

            const m =
              pageIndex >= 0
                ? margins(draft, pageIndex)
                : {
                    topMm: draft.meta.margins.topMm,
                    bottomMm: draft.meta.margins.bottomMm,
                    leftMm: draft.meta.margins.outsideMm,
                    rightMm: draft.meta.margins.outsideMm,
                  };
            const safeMarginRect = {
              x: m.leftMm,
              y: m.topMm,
              w: Math.max(1, pageW - m.leftMm - m.rightMm),
              h: Math.max(1, pageH - m.topMm - m.bottomMm),
            };

            const boxes: AlignableBox[] = [];
            for (const el of draftPage.elements) {
              if (selectedIds.includes(el.id)) {
                boxes.push({
                  id: el.id,
                  x: el.x,
                  y: el.y,
                  w: el.w,
                  h: el.h,
                  rotation: el.rotation,
                  locked: el.locked,
                });
                continue;
              }
              const def = getElementDefinition(el);
              if (def && def.capabilities.isGroup && 'children' in el) {
                const group = el as GroupElement;
                const rot = group.rotation || 0;
                const gcx = group.x + group.w / 2;
                const gcy = group.y + group.h / 2;
                const rad = (rot * Math.PI) / 180;
                const cos = Math.cos(rad);
                const sin = Math.sin(rad);

                for (const child of group.children) {
                  if (!selectedIds.includes(child.id)) continue;
                  if (!rot) {
                    boxes.push({
                      id: child.id,
                      x: group.x + child.x,
                      y: group.y + child.y,
                      w: child.w,
                      h: child.h,
                      rotation: child.rotation,
                      locked: child.locked || group.locked,
                    });
                  } else {
                    const lcx = group.x + child.x + child.w / 2 - gcx;
                    const lcy = group.y + child.y + child.h / 2 - gcy;
                    const wcx = lcx * cos - lcy * sin + gcx;
                    const wcy = lcx * sin + lcy * cos + gcy;
                    boxes.push({
                      id: child.id,
                      x: wcx - child.w / 2,
                      y: wcy - child.h / 2,
                      w: child.w,
                      h: child.h,
                      rotation: (child.rotation || 0) + rot,
                      locked: child.locked || group.locked,
                    });
                  }
                }
              }
            }

            if (boxes.length === 0) return;

            const refRect = resolveAlignReferenceRect(boxes, pageRect, safeMarginRect, target);
            const deltas: AlignDelta[] = computeAlignDeltas(boxes, direction, refRect);
            if (deltas.length === 0) return;

            const deltaMap = new Map(deltas.map((d) => [d.id, d]));

            for (let i = 0; i < draftPage.elements.length; i++) {
              const el = draftPage.elements[i];
              const directDelta = deltaMap.get(el.id);
              if (directDelta && !el.locked) {
                el.x = Number((el.x + directDelta.dx).toFixed(4));
                el.y = Number((el.y + directDelta.dy).toFixed(4));
                continue;
              }

              const def = getElementDefinition(el);
              if (def && def.capabilities.isGroup && 'children' in el) {
                const group = el as GroupElement;
                if (group.locked) continue;
                const hasChildDelta = group.children.some((c) => deltaMap.has(c.id) && !c.locked);
                if (hasChildDelta) {
                  draftPage.elements[i] = updateGroupAfterChildrenMove(group, deltaMap);
                }
              }
            }
          }
        ) as [Document, Patch[], Patch[]];

        if (patches.length === 0) return;

        if (currentState._isBatching) {
          set({
            document: nextDoc,
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          });
        } else {
          set((state) => ({
            document: nextDoc,
            past: [...state.past, { patches, inversePatches, label: 'alignSelection' }].slice(-MAX_HISTORY),
            future: [],
          }));
        }
      },

      distributeSelection: (pageId, axis) => {
        const currentState = get();
        const selectedIds = currentState.selection;
        if (selectedIds.length < 3) return;

        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            const draftPage = getPageInDraft(draft, pageId);
            if (!draftPage) return;

            const boxes: AlignableBox[] = [];
            for (const el of draftPage.elements) {
              if (selectedIds.includes(el.id)) {
                boxes.push({
                  id: el.id,
                  x: el.x,
                  y: el.y,
                  w: el.w,
                  h: el.h,
                  rotation: el.rotation,
                  locked: el.locked,
                });
                continue;
              }
              const def = getElementDefinition(el);
              if (def && def.capabilities.isGroup && 'children' in el) {
                const group = el as GroupElement;
                const rot = group.rotation || 0;
                const gcx = group.x + group.w / 2;
                const gcy = group.y + group.h / 2;
                const rad = (rot * Math.PI) / 180;
                const cos = Math.cos(rad);
                const sin = Math.sin(rad);

                for (const child of group.children) {
                  if (!selectedIds.includes(child.id)) continue;
                  if (!rot) {
                    boxes.push({
                      id: child.id,
                      x: group.x + child.x,
                      y: group.y + child.y,
                      w: child.w,
                      h: child.h,
                      rotation: child.rotation,
                      locked: child.locked || group.locked,
                    });
                  } else {
                    const lcx = group.x + child.x + child.w / 2 - gcx;
                    const lcy = group.y + child.y + child.h / 2 - gcy;
                    const wcx = lcx * cos - lcy * sin + gcx;
                    const wcy = lcx * sin + lcy * cos + gcy;
                    boxes.push({
                      id: child.id,
                      x: wcx - child.w / 2,
                      y: wcy - child.h / 2,
                      w: child.w,
                      h: child.h,
                      rotation: (child.rotation || 0) + rot,
                      locked: child.locked || group.locked,
                    });
                  }
                }
              }
            }

            const deltas = computeDistributeDeltas(boxes, axis);
            if (deltas.length === 0) return;

            const deltaMap = new Map(deltas.map((d) => [d.id, d]));

            for (let i = 0; i < draftPage.elements.length; i++) {
              const el = draftPage.elements[i];
              const directDelta = deltaMap.get(el.id);
              if (directDelta && !el.locked) {
                el.x = Number((el.x + directDelta.dx).toFixed(4));
                el.y = Number((el.y + directDelta.dy).toFixed(4));
                continue;
              }

              const def = getElementDefinition(el);
              if (def && def.capabilities.isGroup && 'children' in el) {
                const group = el as GroupElement;
                if (group.locked) continue;
                const hasChildDelta = group.children.some((c) => deltaMap.has(c.id) && !c.locked);
                if (hasChildDelta) {
                  draftPage.elements[i] = updateGroupAfterChildrenMove(group, deltaMap);
                }
              }
            }
          }
        ) as [Document, Patch[], Patch[]];

        if (patches.length === 0) return;

        if (currentState._isBatching) {
          set({
            document: nextDoc,
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          });
        } else {
          set((state) => ({
            document: nextDoc,
            past: [...state.past, { patches, inversePatches, label: 'distributeSelection' }].slice(-MAX_HISTORY),
            future: [],
          }));
        }
      },

      cycleSelection: (pageId, direction) => {
        const currentState = get();
        const page = getPageInDraft(currentState.document, pageId);
        if (!page || page.elements.length === 0) return;

        const unhidden = page.elements.filter((el) => !el.hidden);
        if (unhidden.length === 0) return;

        const currentSelectedId = currentState.selection[0];
        const currentIndex = unhidden.findIndex((el) => el.id === currentSelectedId);

        let nextIndex: number;
        if (currentIndex === -1) {
          nextIndex = direction === 'next' ? 0 : unhidden.length - 1;
        } else {
          if (direction === 'next') {
            nextIndex = (currentIndex + 1) % unhidden.length;
          } else {
            nextIndex = (currentIndex - 1 + unhidden.length) % unhidden.length;
          }
        }

        const nextId = unhidden[nextIndex]?.id;
        if (!nextId) return;
        set((state) => ({
          ui: { ...state.ui, selection: [nextId] },
          selection: [nextId],
        }));
      },

      transaction: (label, fn) => {
        const state = get();
        if (state._isBatching) {
          fn();
          return;
        }

        set({ _isBatching: true, _batchPatches: [], _batchInversePatches: [] });
        try {
          fn();
        } finally {
          const updatedState = get();
          const patches = updatedState._batchPatches || [];
          const inversePatches = updatedState._batchInversePatches || [];

          set({
            _isBatching: false,
            _batchPatches: undefined,
            _batchInversePatches: undefined,
          });

          if (patches.length > 0) {
            set((s) => ({
              past: [...s.past, { patches, inversePatches, label }].slice(-MAX_HISTORY),
              future: [],
            }));
          }
        }
      },

      undo: () => {
        const state = get();
        if (state.past.length === 0) return;

        const lastEntry = state.past[state.past.length - 1];
        const newPast = state.past.slice(0, state.past.length - 1);
        const prevDoc = applyPatches(state.document, lastEntry.inversePatches);
        const rawSelection =
          lastEntry.selectionBefore !== undefined ? lastEntry.selectionBefore : state.selection;
        const nextSelection = sanitizeSelectionForDoc(prevDoc, rawSelection);

        set((s) => ({
          document: prevDoc,
          selection: nextSelection,
          ui: { ...s.ui, selection: nextSelection },
          past: newPast,
          future: [lastEntry, ...state.future],
        }));
      },

      redo: () => {
        const state = get();
        if (state.future.length === 0) return;

        const nextEntry = state.future[0];
        const newFuture = state.future.slice(1);
        const nextDoc = applyPatches(state.document, nextEntry.patches);
        const rawSelection =
          nextEntry.selectionAfter !== undefined ? nextEntry.selectionAfter : state.selection;
        const nextSelection = sanitizeSelectionForDoc(nextDoc, rawSelection);

        set((s) => ({
          document: nextDoc,
          selection: nextSelection,
          ui: { ...s.ui, selection: nextSelection },
          past: [...state.past, nextEntry],
          future: newFuture,
        }));
      },

      runPreflight: (options) => {
        const doc = get().document;
        const docHash = hashDocument(doc);
        const result = preflight(doc, options);
        const { errors, warnings } = result.summary;

        let status: PreflightStatusType = 'ready';
        if (errors > 0 || warnings > 0) {
          status = 'issues';
        }

        set((state) => ({
          ui: {
            ...state.ui,
            preflight: {
              status,
              result,
              lastCheckedDocHash: docHash,
              isChecking: false,
            },
          },
        }));

        return result;
      },

      fixPreflightIssue: (issue) => {
        if (!issue.fix) return;

        if (issue.fix.kind === 'adjustCoverForSpine') {
          get().adjustCover();
          get().runPreflight();
          return;
        }

        const { kind, elementId } = issue.fix;
        const pageId = issue.pageId;
        if (!pageId) return;

        if (kind === 'removeElement') {
          get().deleteElement(pageId, elementId);
        } else if (kind === 'moveIntoSafeZone') {
          const doc = get().document;
          const pageIndex = doc.pages.findIndex((p) => p.id === pageId);
          if (pageIndex !== -1) {
            const page = doc.pages[pageIndex];
            const el = page.elements.find((e) => e.id === elementId);
            if (el) {
              const pageMargins = margins(doc, pageIndex);
              const trimW = doc.meta.trim.widthMm;
              const trimH = doc.meta.trim.heightMm;

              const safeMinX = pageMargins.leftMm;
              const safeMaxX = trimW - pageMargins.rightMm;
              const safeMinY = pageMargins.topMm;
              const safeMaxY = trimH - pageMargins.bottomMm;

              const bounds = getElementBounds(el);
              let deltaX = 0;
              let deltaY = 0;

              if (bounds.x < safeMinX) {
                deltaX = safeMinX - bounds.x;
              } else if (bounds.x + bounds.w > safeMaxX) {
                deltaX = safeMaxX - (bounds.x + bounds.w);
              }

              if (bounds.y < safeMinY) {
                deltaY = safeMinY - bounds.y;
              } else if (bounds.y + bounds.h > safeMaxY) {
                deltaY = safeMaxY - (bounds.y + bounds.h);
              }

              const newX = Number((el.x + deltaX).toFixed(2));
              const newY = Number((el.y + deltaY).toFixed(2));

              get().updateElement(pageId, elementId, { x: newX, y: newY });
            }
          }
        }

        // Re-run preflight immediately
        get().runPreflight();
      },

      setPreflightChecking: (isChecking) => {
        set((state) => ({
          ui: {
            ...state.ui,
            preflight: {
              ...state.ui.preflight,
              isChecking,
              status: isChecking ? 'checking' : state.ui.preflight.status,
            },
          },
        }));
      },

      setActiveInspectorTab: (tab) => {
        set((state) => ({
          ui: {
            ...state.ui,
            activeInspectorTab: tab,
          },
        }));
      },
      
      applyBatch: (options: BatchOptions) => {
        const { document, transaction, activePageId } = get();
        const plannedPages = planBatch(options, document.meta);
        
        transaction('batchGenerate', () => {
          const currentState = get();
          const insertIdx = options.insertAt === 'after'
            ? currentState.document.pages.findIndex((p) => p.id === activePageId) + 1
            : currentState.document.pages.length;

          const [nextDoc, patches, inversePatches] = produceWithPatches(
            currentState.document,
            (draft: Document) => {
              draft.pages.splice(insertIdx, 0, ...plannedPages);
            }
          ) as [Document, Patch[], Patch[]];

          set({
            document: nextDoc,
            _batchPatches: [...(currentState._batchPatches || []), ...patches],
            _batchInversePatches: [...inversePatches, ...(currentState._batchInversePatches || [])],
          });
        });
      },

      updatePageSetup: (updates: PageSetupUpdates) => {
        const currentState = get();
        const [nextDoc, patches, inversePatches] = produceWithPatches(
          currentState.document,
          (draft: Document) => {
            if (updates.trim) {
              draft.meta.trim = {
                preset: updates.trim.preset,
                widthMm: Math.max(50, Number(updates.trim.widthMm)),
                heightMm: Math.max(50, Number(updates.trim.heightMm)),
              };
            }
            if (updates.bleedMm !== undefined) {
              draft.meta.bleedMm = Math.max(0, Number(updates.bleedMm));
            }
            if (updates.paper) {
              draft.meta.paper = updates.paper;
            }
            if (updates.margins) {
              draft.meta.margins = {
                topMm: Math.max(0, Number(updates.margins.topMm)),
                bottomMm: Math.max(0, Number(updates.margins.bottomMm)),
                insideMm: Math.max(0, Number(updates.margins.insideMm)),
                outsideMm: Math.max(0, Number(updates.margins.outsideMm)),
              };
            }
            draft.meta.updatedAt = new Date().toISOString();
          }
        ) as [Document, Patch[], Patch[]];

        if (patches.length === 0) return;

        set((state) => ({
          document: nextDoc,
          past: [...state.past, { patches, inversePatches, label: 'updatePageSetup' }].slice(-MAX_HISTORY),
          future: [],
        }));
      },
    };
  });
}

export const useDocumentStore = createDocumentStore();

if (typeof window !== 'undefined') {
  (window as unknown as { __DOCUMENT_STORE__?: typeof useDocumentStore }).__DOCUMENT_STORE__ = useDocumentStore;
}

export default useDocumentStore;
