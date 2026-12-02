import { Element, PuzzleElement, TextElement, ShapeElement } from '../schema';
import {
  ElementDefinition,
  ElementRegistry,
  ElementDefinitionNotFoundError,
  DuplicateElementDefinitionError,
} from './types';
import { textDefinition } from './text';
import {
  mazeDefinition,
  wordsearchDefinition,
  sudokuDefinition,
  worksheetDefinition,
} from './puzzles';
import { imageDefinition } from './image';
import { shapeDefinition } from './shape';
import { groupDefinition } from './group';

export function createRegistry(): ElementRegistry {
  const definitions = new Map<string, object>();

  return {
    registerElement<T extends Element = Element>(def: ElementDefinition<T>): void {
      if (definitions.has(def.type)) {
        throw new DuplicateElementDefinitionError(def.type);
      }
      definitions.set(def.type, def);
    },

    unregisterElement(type: string): boolean {
      return definitions.delete(type);
    },

    getDefinition<T extends Element = Element>(type: string): ElementDefinition<T> | undefined {
      const def = definitions.get(type);
      if (!def) return undefined;
      return def as ElementDefinition<T>;
    },

    requireDefinition<T extends Element = Element>(type: string): ElementDefinition<T> {
      const def = definitions.get(type);
      if (!def) throw new ElementDefinitionNotFoundError(type);
      return def as ElementDefinition<T>;
    },

    listDefinitions(): ElementDefinition[] {
      return Array.from(definitions.values()) as ElementDefinition[];
    },
  };
}

// Global default registry
const defaultRegistry = createRegistry();
defaultRegistry.registerElement(textDefinition);
defaultRegistry.registerElement(mazeDefinition);
defaultRegistry.registerElement(wordsearchDefinition);
defaultRegistry.registerElement(sudokuDefinition);
defaultRegistry.registerElement(worksheetDefinition);
defaultRegistry.registerElement(imageDefinition);
defaultRegistry.registerElement(shapeDefinition);
defaultRegistry.registerElement(groupDefinition);

export function registerElement<T extends Element = Element>(def: ElementDefinition<T>): void {
  defaultRegistry.registerElement(def);
}

export function unregisterElement(type: string): boolean {
  return defaultRegistry.unregisterElement(type);
}

export function getDefinition(type: 'text'): ElementDefinition<TextElement> | undefined;
export function getDefinition(type: 'shape'): ElementDefinition<ShapeElement> | undefined;
export function getDefinition(type: 'puzzle'): ElementDefinition<PuzzleElement> | undefined;
export function getDefinition(type: 'maze' | 'wordsearch' | 'sudoku' | 'worksheet'): ElementDefinition<PuzzleElement> | undefined;
export function getDefinition<T extends Element = Element>(type: string): ElementDefinition<T> | undefined;
export function getDefinition<T extends Element = Element>(type: string): ElementDefinition<T> | undefined {
  return defaultRegistry.getDefinition<T>(type);
}

export function requireDefinition(type: 'text'): ElementDefinition<TextElement>;
export function requireDefinition(type: 'shape'): ElementDefinition<ShapeElement>;
export function requireDefinition(type: 'puzzle'): ElementDefinition<PuzzleElement>;
export function requireDefinition(type: 'maze' | 'wordsearch' | 'sudoku' | 'worksheet'): ElementDefinition<PuzzleElement>;
export function requireDefinition<T extends Element = Element>(type: string): ElementDefinition<T>;
export function requireDefinition<T extends Element = Element>(type: string): ElementDefinition<T> {
  return defaultRegistry.requireDefinition<T>(type);
}

/**
 * Resolves the appropriate ElementDefinition for an Element instance.
 * For puzzles, resolves by puzzle kind (e.g. 'maze', 'wordsearch').
 */
export function getElementDefinition(el: Element): ElementDefinition<Element> | undefined {
  if (el.type === 'puzzle') {
    const kind = el.params?.kind;
    if (kind) return getDefinition<Element>(kind);
  }
  return getDefinition<Element>(el.type);
}

export function listDefinitions(): ElementDefinition[] {
  return defaultRegistry.listDefinitions();
}

