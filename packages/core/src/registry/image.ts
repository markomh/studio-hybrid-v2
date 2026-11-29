import { ImageElement } from '../schema';
import { ElementDefinition, Capabilities } from './types';
import { ImagePrimitive } from '../layout';
import { newId } from '../ids';

export const IMAGE_CAPABILITIES: Capabilities = {
  rotate: true,
  flipH: true,
  opacity: true,
  typography: false,
  fill: false,
  stroke: false,
  engine: null,
  solutionKey: false,
};

export const imageDefinition: ElementDefinition<ImageElement> = {
  type: 'image',
  labelKey: 'elements.image',
  capabilities: IMAGE_CAPABILITIES,
  propertySchema: [
    {
      key: 'fit',
      labelKey: 'image.fit',
      kind: 'select',
      group: 'basic',
      options: [
        { value: 'contain', labelKey: 'image.fitContain' },
        { value: 'cover', labelKey: 'image.fitCover' },
        { value: 'stretch', labelKey: 'image.fitStretch' },
      ],
      quick: 1,
    },
  ],
  palette: [
    {
      id: 'image-placeholder',
      category: 'images',
      labelKey: 'palette.image',
      descriptionKey: 'palette.imageDesc',
      icon: 'Image',
      keywords: ['gambar', 'foto', 'unggah', 'image', 'photo', 'upload'],
      create: (ctx) => ({
        id: newId(),
        type: 'image',
        x: ctx.margins.leftMm,
        y: ctx.margins.topMm,
        w: Math.min(100, (ctx.pageWidthMm - ctx.margins.leftMm - ctx.margins.rightMm) * 0.6),
        h: 60,
        rotation: 0,
        opacity: 1,
        locked: false,
        hidden: false,
        source: { kind: 'asset', assetId: '__placeholder__' },
        fit: 'contain',
        flipH: false,
      }),
    },
  ],
  createDefault: (ctx) => ({
    id: newId(),
    type: 'image',
    x: ctx.margins.leftMm,
    y: ctx.margins.topMm,
    w: 60,
    h: 60,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    source: { kind: 'asset', assetId: '__placeholder__' },
    fit: 'contain',
    flipH: false,
  }),
  layout(el) {
    if (el.source.kind !== 'asset') return [];

    return [
      {
        kind: 'image',
        elementId: el.id,
        assetId: el.source.assetId,
        x: el.x,
        y: el.y,
        width: el.w,
        height: el.h,
        opacity: el.opacity,
        rotation: el.rotation,
        rotationCenter: { x: el.x + el.w / 2, y: el.y + el.h / 2 },
        fit: el.fit,
        flipH: el.flipH,
        crop: el.crop,
      } as ImagePrimitive,
    ];
  },
  getAssetIds(el) {
    if (el.source.kind === 'asset') {
      return [el.source.assetId];
    }
    return [];
  },
};
