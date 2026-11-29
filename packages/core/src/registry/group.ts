import { GroupElement } from '../schema';
import { newId } from '../ids';
import {
  Capabilities,
  ElementDefinition,
} from './types';
import { getElementDefinition } from './registry';
import { LayoutPrimitive } from '../layout';
import { ungroup } from '../geometry/group';

export const GROUP_CAPABILITIES: Capabilities = {
  rotate: true,
  flipH: false,
  opacity: false,
  typography: false,
  fill: false,
  stroke: false,
  engine: null,
  solutionKey: false,
  isGroup: true,
};

/**
 * Layout for GroupElement.
 * It flattens the group by calculating absolute coordinates for children
 * (absorbing group rotation) and then calling their respective layout functions.
 */
export const groupDefinition: ElementDefinition<GroupElement> = {
  type: 'group',
  labelKey: 'elements.group',
  capabilities: GROUP_CAPABILITIES,
  propertySchema: [],
  palette: [],
  createDefault: () => ({
    id: newId(),
    type: 'group',
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    children: [],
  }),
  layout: (el, ctx) => {
    const primitives: LayoutPrimitive[] = [];
    
    // Use the ungroup logic to get absolute elements (absorbed rotation)
    const absoluteElements = ungroup(el);

    for (const child of absoluteElements) {
      const def = getElementDefinition(child);
      if (def) {
        primitives.push(...def.layout(child as never, ctx));
      }
    }

    return primitives;
  },
};
