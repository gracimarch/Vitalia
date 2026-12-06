import {
  clamp,
  computeProximityImpulse,
  Point2D,
  sampleOrganicWind,
  SpringState,
  stepSpring,
  WindSample,
} from './springPhysics';
import { HERO_BAKED_ATLASES, PLANT_ATLASES, PlantAtlas, SpriteFrame } from './spriteAtlas';

export type BotanicalPlantId =
  | 'bell-flower-left'
  | 'bell-flower-right'
  | 'tulip-large'
  | 'tulip-small'
  | 'daisy-center';

export const HERO_NOISE_ASSET_SRC = '/assets/images/hero/webp/noise.webp';

export const LAND_ASSETS = {
  left: {
    src: '/assets/images/hero/webp/land_v1.webp?v=2',
    width: 1400,
    height: 920,
  },
  right: {
    src: '/assets/images/hero/webp/land_v2.webp?v=2',
    width: 1600,
    height: 1052,
  },
} as const;

export const HERO_BAKED_LAND_ASSETS = {
  left: {
    src: '/assets/images/hero/baked/land_v1.webp',
    width: 1400,
    height: 920,
  },
  right: {
    src: '/assets/images/hero/baked/land_v2.webp',
    width: 1600,
    height: 1052,
  },
} as const;

export const PLANT_VIEWBOXES: Record<BotanicalPlantId, { width: number; height: number }> = {
  'bell-flower-left': { width: 734.1, height: 1121.67 },
  'bell-flower-right': { width: 736.94, height: 1117.13 },
  'tulip-large': { width: 611.9, height: 865.37 },
  'tulip-small': { width: 191.03, height: 635.98 },
  'daisy-center': { width: 349.48, height: 605.54 },
};

export interface Rect2D {
  x: number;
  y: number;
  width: number;
  height: number;
  hidden?: boolean;
}

export interface HeroLayoutRects {
  landLeft: Rect2D;
  landRight: Rect2D;
  plants: Record<BotanicalPlantId, Rect2D>;
}

/**
 * Computes responsive positions and sizes for all hills and flowers matching
 * the botanical landscape composition across desktop, tablet, and mobile viewports.
 */
export function computeHeroLayout(width: number, height: number): HeroLayoutRects {
  const safeH = Math.max(height, 480);

  if (width <= 480) {
    // Cap effective height by width so narrow phones (320-375px) don't crowd horizontally
    const refH = Math.min(safeH, width * 2.15);
    const landLeftH = 0.38 * safeH;
    const landLeftW = 0.88 * width;
    const landRightH = 0.46 * safeH;
    const landRightW = 1.15 * width;

    const bellLeftH = 0.44 * refH;
    const bellLeftW = bellLeftH * (734.1 / 1121.67);
    const daisyH = 0.24 * refH;
    const daisyW = daisyH * (349.48 / 605.54);
    const tulipLargeH = 0.4 * refH;
    const tulipLargeW = tulipLargeH * (611.9 / 865.37);

    return {
      landLeft: { x: -0.2 * width, y: safeH - landLeftH + 0.18 * safeH, width: landLeftW, height: landLeftH },
      landRight: { x: width - landRightW + 0.22 * width, y: safeH - landRightH + 0.2 * safeH, width: landRightW, height: landRightH },
      plants: {
        'bell-flower-left': { x: -0.14 * width, y: safeH - bellLeftH - 0.04 * safeH, width: bellLeftW, height: bellLeftH },
        'tulip-small': { x: 0, y: safeH, width: 0, height: 0, hidden: true },
        'daisy-center': { x: (width - daisyW) * 0.5, y: safeH - daisyH + 0.01 * safeH, width: daisyW, height: daisyH },
        'tulip-large': { x: width - tulipLargeW + 0.12 * width, y: safeH - tulipLargeH - 0.04 * safeH, width: tulipLargeW, height: tulipLargeH },
        'bell-flower-right': { x: 0, y: safeH, width: 0, height: 0, hidden: true },
      },
    };
  }

  if (width <= 768) {
    const refH = Math.min(safeH, width * 1.65);
    const landLeftH = 0.38 * safeH;
    const landLeftW = 0.86 * width;
    const landRightH = 0.46 * safeH;
    const landRightW = 1.14 * width;

    const bellLeftH = 0.46 * refH;
    const bellLeftW = bellLeftH * (734.1 / 1121.67);
    const daisyH = 0.25 * refH;
    const daisyW = daisyH * (349.48 / 605.54);
    const tulipLargeH = 0.41 * refH;
    const tulipLargeW = tulipLargeH * (611.9 / 865.37);

    return {
      landLeft: { x: -0.18 * width, y: safeH - landLeftH + 0.18 * safeH, width: landLeftW, height: landLeftH },
      landRight: { x: width - landRightW + 0.2 * width, y: safeH - landRightH + 0.2 * safeH, width: landRightW, height: landRightH },
      plants: {
        'bell-flower-left': { x: -0.11 * width, y: safeH - bellLeftH - 0.04 * safeH, width: bellLeftW, height: bellLeftH },
        'tulip-small': { x: 0, y: safeH, width: 0, height: 0, hidden: true },
        'daisy-center': { x: (width - daisyW) * 0.5, y: safeH - daisyH + 0.01 * safeH, width: daisyW, height: daisyH },
        'tulip-large': { x: width - tulipLargeW + 0.1 * width, y: safeH - tulipLargeH - 0.04 * safeH, width: tulipLargeW, height: tulipLargeH },
        'bell-flower-right': { x: 0, y: safeH, width: 0, height: 0, hidden: true },
      },
    };
  }

  if (width <= 1024) {
    const landLeftH = 0.5 * safeH;
    const landLeftW = 0.68 * width;
    const landRightH = 0.62 * safeH;
    const landRightW = 0.92 * width;

    const bellLeftH = 0.54 * safeH;
    const bellLeftW = bellLeftH * (734.1 / 1121.67);
    const tulipSmallH = 0.31 * safeH;
    const tulipSmallW = tulipSmallH * (191.03 / 635.98);
    const daisyH = 0.3 * safeH;
    const daisyW = daisyH * (349.48 / 605.54);
    const tulipLargeH = 0.38 * safeH;
    const tulipLargeW = tulipLargeH * (611.9 / 865.37);
    const bellRightH = 0.66 * safeH;
    const bellRightW = bellRightH * (736.94 / 1117.13);

    return {
      landLeft: { x: -0.16 * width, y: safeH - landLeftH + 0.3 * safeH, width: landLeftW, height: landLeftH },
      landRight: { x: width - landRightW + 0.16 * width, y: safeH - landRightH + 0.34 * safeH, width: landRightW, height: landRightH },
      plants: {
        'bell-flower-left': { x: -0.04 * width, y: safeH - bellLeftH + 0.015 * safeH, width: bellLeftW, height: bellLeftH },
        'tulip-small': { x: 0.3 * width, y: safeH - tulipSmallH - 0.13 * safeH, width: tulipSmallW, height: tulipSmallH },
        'daisy-center': { x: 0.45 * width, y: safeH - daisyH + 0.01 * safeH, width: daisyW, height: daisyH },
        'tulip-large': { x: width - tulipLargeW - 0.1 * width, y: safeH - tulipLargeH + 0.01 * safeH, width: tulipLargeW, height: tulipLargeH },
        'bell-flower-right': { x: width - bellRightW + 0.065 * width, y: safeH - bellRightH + 0.015 * safeH, width: bellRightW, height: bellRightH },
      },
    };
  }

  // Desktop (> 1024px)
  const landLeftH = 0.62 * safeH;
  const landLeftW = 0.58 * width;
  const landRightH = 0.8 * safeH;
  const landRightW = 0.8 * width;

  const bellLeftH = clamp(0.66 * safeH, 300, 700);
  const bellLeftW = bellLeftH * (734.1 / 1121.67);
  const tulipSmallH = clamp(0.39 * safeH, 175, 410);
  const tulipSmallW = tulipSmallH * (191.03 / 635.98);
  const daisyH = clamp(0.36 * safeH, 170, 390);
  const daisyW = daisyH * (349.48 / 605.54);
  const tulipLargeH = clamp(0.48 * safeH, 220, 510);
  const tulipLargeW = tulipLargeH * (611.9 / 865.37);
  const bellRightH = clamp(0.8 * safeH, 340, 840);
  const bellRightW = bellRightH * (736.94 / 1117.13);

  return {
    landLeft: { x: -0.12 * width, y: safeH - landLeftH + 0.36 * safeH, width: landLeftW, height: landLeftH },
    landRight: { x: width - landRightW + 0.12 * width, y: safeH - landRightH + 0.42 * safeH, width: landRightW, height: landRightH },
    plants: {
      'bell-flower-left': { x: -0.025 * width, y: safeH - bellLeftH + 0.02 * safeH, width: bellLeftW, height: bellLeftH },
      'tulip-small': { x: 0.33 * width, y: safeH - tulipSmallH - 0.1 * safeH, width: tulipSmallW, height: tulipSmallH },
      'daisy-center': { x: 0.465 * width, y: safeH - daisyH + 0.015 * safeH, width: daisyW, height: daisyH },
      'tulip-large': { x: width - tulipLargeW - 0.12 * width, y: safeH - tulipLargeH + 0.015 * safeH, width: tulipLargeW, height: tulipLargeH },
      'bell-flower-right': { x: width - bellRightW + 0.09 * width, y: safeH - bellRightH + 0.02 * safeH, width: bellRightW, height: bellRightH },
    },
  };
}

/**
 * Responsive composition for the auth pages' narrow visual panel.
 *
 * It reuses the exact same land textures and plant rigs as the Hero, but
 * rearranges them for a portrait card panel (desktop) or a short banner
 * (mobile). Only the bell flower and the water lily (Asset 9 / daisy rig)
 * are placed in the scene.
 */
export function computeAuthLayout(width: number, height: number): HeroLayoutRects {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  // The auth panel is a tall portrait card on desktop and a wide, short
  // banner on mobile. Switch compositions based on the panel aspect ratio.
  const isBanner = w > h * 1.08;

  if (isBanner) {
    const landLeftH = 0.88 * h;
    const landLeftW = landLeftH * (1400 / 920);
    const landRightH = 1.02 * h;
    const landRightW = landRightH * (1600 / 1052);

    const bellH = 0.96 * h;
    const bellW = bellH * (734.1 / 1121.67);
    const lilyH = 0.62 * h;
    const lilyW = lilyH * (349.48 / 605.54);

    return {
      landLeft: { x: -0.16 * w, y: h - landLeftH + 0.16 * h, width: landLeftW, height: landLeftH },
      landRight: { x: w - landRightW + 0.1 * w, y: h - landRightH + 0.16 * h, width: landRightW, height: landRightH },
      plants: {
        'bell-flower-left': { x: -0.04 * w, y: h - bellH + 0.08 * h, width: bellW, height: bellH },
        'tulip-small': { x: 0, y: h, width: 0, height: 0, hidden: true },
        'daisy-center': { x: w - lilyW - 0.1 * w, y: h - lilyH - 0.03 * h, width: lilyW, height: lilyH },
        'tulip-large': { x: 0, y: h, width: 0, height: 0, hidden: true },
        'bell-flower-right': { x: 0, y: h, width: 0, height: 0, hidden: true },
      },
    };
  }

  // Portrait card panel. Keep hills low so the sky and the copy have room,
  // then let the bell frame the left edge and the lily sit on the right hill.
  const landLeftW = 0.92 * w;
  const landLeftH = landLeftW / (1400 / 920);
  const landRightW = 1.18 * w;
  const landRightH = landRightW / (1600 / 1052);

  const bellH = Math.min(0.64 * h, 1.14 * w);
  const bellW = bellH * (734.1 / 1121.67);
  const lilyH = Math.min(0.4 * h, 0.7 * w);
  const lilyW = lilyH * (349.48 / 605.54);

  return {
    landLeft: { x: -0.3 * w, y: h - landLeftH + 0.15 * h, width: landLeftW, height: landLeftH },
    landRight: { x: w - landRightW + 0.34 * w, y: h - landRightH + 0.15 * h, width: landRightW, height: landRightH },
    plants: {
      'bell-flower-left': { x: -0.06 * w, y: h - bellH + 0.03 * h, width: bellW, height: bellH },
      'tulip-small': { x: 0, y: h, width: 0, height: 0, hidden: true },
      'daisy-center': { x: w - lilyW - 0.08 * w, y: h - lilyH - 0.01 * h, width: lilyW, height: lilyH },
      'tulip-large': { x: 0, y: h, width: 0, height: 0, hidden: true },
      'bell-flower-right': { x: 0, y: h, width: 0, height: 0, hidden: true },
    },
  };
}

// ───────────────────────────────────────────────────────────────────────────
// Declarative Skeletal Tree Specifications
// ───────────────────────────────────────────────────────────────────────────

type ChildDraw =
  | { kind: 'bone'; index: number }
  | { kind: 'leaf'; index: number }
  | { kind: 'head'; index: number };

interface JointCap {
  x: number;
  y: number;
  r: number;
  dir: 'up' | 'right' | 'left';
}

interface BoneSpec {
  pivot: Point2D;
  weight: number;
  waveLag: number;
  chainIndex: number;
  normPos: Point2D;
  stemSprite: string;
  /** Sub-rectangle in plant SVG space to blit. */
  slice: [number, number, number, number];
  /** Optional rounded joint caps at proximal/distal cuts to eliminate bend notches. */
  proximalCap?: JointCap;
  distalCap?: JointCap;
  /** Optional static sprite alignment rotation around a distal anchor (e.g. flower head pivot). */
  spriteAlign?: { cx: number; cy: number; rad: number };
  beforeStem?: ChildDraw[];
  afterStem?: ChildDraw[];
}

interface HeadSpec {
  pivot: Point2D;
  kind: 'pendulum' | 'upright' | 'daisy';
  phaseOffset: number;
  followGain: number;
  parentBoneIndices: number[];
  normPos: Point2D;
  layers?: Array<{ sprite: string; shiftX: number; shiftY: number }>;
  petals?: Array<{ sprite: string; spreadSign: number }>;
}

interface LeafSpec {
  sprite: string;
  pivot: Point2D;
  side: -1 | 1;
  phaseOffset: number;
  normPos: Point2D;
}

interface PlantRigSpec {
  width: number;
  height: number;
  bones: BoneSpec[];
  heads: HeadSpec[];
  leaves: LeafSpec[];
}

function normPt(plant: BotanicalPlantId, x: number, y: number): Point2D {
  const vb = PLANT_VIEWBOXES[plant];
  return { x: x / vb.width, y: y / vb.height };
}

const RIG_SPECS: Record<BotanicalPlantId, PlantRigSpec> = {
  'bell-flower-left': {
    ...PLANT_VIEWBOXES['bell-flower-left'],
    bones: [
      // 0: Main trunk base
      {
        pivot: { x: 112.0, y: 1120 },
        weight: 0.2,
        waveLag: 0,
        chainIndex: 0,
        normPos: normPt('bell-flower-left', 116, 980),
        stemSprite: 'topStem',
        slice: [98, 840, 240, 1122],
        distalCap: { x: 121.0, y: 855, r: 12.5, dir: 'up' },
        beforeStem: [{ kind: 'bone', index: 1 }],
        afterStem: [
          { kind: 'leaf', index: 0 },
          { kind: 'bone', index: 3 },
        ],
      },
      // 1: Lower branch segment 0 (aligned around bottom bell pivot so base meets trunk centerline)
      {
        pivot: { x: 120.0, y: 865 },
        weight: 0.34,
        waveLag: 0.14,
        chainIndex: 1,
        normPos: normPt('bell-flower-left', 200, 690),
        stemSprite: 'lowStem',
        spriteAlign: { cx: 465.7, cy: 534.9, rad: 1.7 * (Math.PI / 180) },
        slice: [116, 658, 205, 887],
        distalCap: { x: 180.0, y: 666.6, r: 13.5, dir: 'up' },
        afterStem: [{ kind: 'bone', index: 2 }],
      },
      // 2: Lower branch segment 1 -> arch tip + bottom bell
      {
        pivot: { x: 180.0, y: 666.6 },
        weight: 0.36,
        waveLag: 0.24,
        chainIndex: 1,
        normPos: normPt('bell-flower-left', 235, 590),
        stemSprite: 'lowStem',
        spriteAlign: { cx: 465.7, cy: 534.9, rad: 1.7 * (Math.PI / 180) },
        slice: [168, 506, 304, 691],
        proximalCap: { x: 180.0, y: 666.6, r: 13.5, dir: 'up' },
        distalCap: { x: 287.8, y: 538.2, r: 14.5, dir: 'right' },
        afterStem: [{ kind: 'bone', index: 9 }],
      },
      // 3: Upper main trunk
      {
        pivot: { x: 121.0, y: 855 },
        weight: 0.28,
        waveLag: 0.09,
        chainIndex: 0,
        normPos: normPt('bell-flower-left', 145, 650),
        stemSprite: 'topStem',
        slice: [98, 435, 200, 870],
        proximalCap: { x: 121.0, y: 855, r: 12.5, dir: 'up' },
        distalCap: { x: 169.0, y: 450, r: 12.5, dir: 'up' },
        beforeStem: [{ kind: 'bone', index: 4 }],
        afterStem: [{ kind: 'bone', index: 6 }],
      },
      // 4: Middle branch segment 0 (aligned around middle bell pivot so base meets trunk centerline)
      {
        pivot: { x: 169.0, y: 447.0 },
        weight: 0.34,
        waveLag: 0.18,
        chainIndex: 2,
        normPos: normPt('bell-flower-left', 205, 370),
        stemSprite: 'midStem',
        spriteAlign: { cx: 422.6, cy: 238.5, rad: 1.8 * (Math.PI / 180) },
        slice: [160, 284, 255, 471],
        distalCap: { x: 230.7, y: 294.0, r: 14.0, dir: 'up' },
        afterStem: [{ kind: 'bone', index: 5 }],
      },
      // 5: Middle branch segment 1 -> middle bell
      {
        pivot: { x: 230.7, y: 294.0 },
        weight: 0.42,
        waveLag: 0.3,
        chainIndex: 2,
        normPos: normPt('bell-flower-left', 335, 240),
        stemSprite: 'midStem',
        spriteAlign: { cx: 422.6, cy: 238.5, rad: 1.8 * (Math.PI / 180) },
        slice: [215, 195, 480, 316],
        proximalCap: { x: 230.7, y: 294.0, r: 14.0, dir: 'up' },
        afterStem: [{ kind: 'head', index: 1 }],
      },
      // 6: Top arch segment 0
      {
        pivot: { x: 169.0, y: 450 },
        weight: 0.25,
        waveLag: 0.16,
        chainIndex: 0,
        normPos: normPt('bell-flower-left', 195, 330),
        stemSprite: 'topStem',
        slice: [145, 210, 246, 465],
        proximalCap: { x: 169.0, y: 450, r: 12.5, dir: 'up' },
        distalCap: { x: 230.0, y: 225, r: 13.5, dir: 'up' },
        afterStem: [{ kind: 'bone', index: 7 }],
      },
      // 7: Top arch segment 1
      {
        pivot: { x: 230.0, y: 225 },
        weight: 0.3,
        waveLag: 0.26,
        chainIndex: 0,
        normPos: normPt('bell-flower-left', 285, 130),
        stemSprite: 'topStem',
        slice: [212, 0, 361, 240],
        proximalCap: { x: 230.0, y: 225, r: 13.5, dir: 'up' },
        distalCap: { x: 345.0, y: 48.0, r: 15.5, dir: 'right' },
        afterStem: [{ kind: 'bone', index: 8 }],
      },
      // 8: Top arch segment 2 -> top bell
      {
        pivot: { x: 345.0, y: 48.0 },
        weight: 0.35,
        waveLag: 0.36,
        chainIndex: 0,
        normPos: normPt('bell-flower-left', 475, 40),
        stemSprite: 'topStem',
        slice: [329, 0, 633, 110],
        proximalCap: { x: 345.0, y: 48.0, r: 15.5, dir: 'right' },
        afterStem: [{ kind: 'head', index: 2 }],
      },
      // 9: Lower branch tip -> bottom bell
      {
        pivot: { x: 287.8, y: 538.2 },
        weight: 0.38,
        waveLag: 0.32,
        chainIndex: 1,
        normPos: normPt('bell-flower-left', 395, 535),
        stemSprite: 'lowStem',
        spriteAlign: { cx: 465.7, cy: 534.9, rad: 1.7 * (Math.PI / 180) },
        slice: [272, 506, 513, 580],
        proximalCap: { x: 287.8, y: 538.2, r: 14.5, dir: 'right' },
        afterStem: [{ kind: 'head', index: 0 }],
      },
    ],
    leaves: [
      {
        sprite: 'leaf',
        pivot: { x: 120.5, y: 860 },
        side: -1,
        phaseOffset: 0.4,
        normPos: normPt('bell-flower-left', 65, 730),
      },
    ],
    heads: [
      {
        pivot: { x: 465.7, y: 534.9 },
        kind: 'pendulum',
        phaseOffset: 0.2,
        followGain: 1.0,
        parentBoneIndices: [0, 1, 2, 9],
        normPos: normPt('bell-flower-left', 525, 610),
        layers: [
          { sprite: 'botInner', shiftX: -2.4, shiftY: 1.2 },
          { sprite: 'botOuter', shiftX: 1.5, shiftY: -0.8 },
        ],
      },
      {
        pivot: { x: 422.6, y: 238.5 },
        kind: 'pendulum',
        phaseOffset: 0.9,
        followGain: 1.12,
        parentBoneIndices: [0, 3, 4, 5],
        normPos: normPt('bell-flower-left', 490, 345),
        layers: [
          { sprite: 'midInner', shiftX: -2.8, shiftY: 1.4 },
          { sprite: 'midOuter', shiftX: 1.7, shiftY: -0.9 },
        ],
      },
      {
        pivot: { x: 601.9, y: 68.0 },
        kind: 'pendulum',
        phaseOffset: 1.5,
        followGain: 1.15,
        parentBoneIndices: [0, 3, 6, 7, 8],
        normPos: normPt('bell-flower-left', 645, 145),
        layers: [
          { sprite: 'topInner', shiftX: -2.5, shiftY: 1.3 },
          { sprite: 'topOuter', shiftX: 1.5, shiftY: -0.8 },
        ],
      },
    ],
  },

  'bell-flower-right': {
    ...PLANT_VIEWBOXES['bell-flower-right'],
    bones: [
      // 0: Base trunk
      {
        pivot: { x: 723.5, y: 1117 },
        weight: 0.2,
        waveLag: 0,
        chainIndex: 0,
        normPos: normPt('bell-flower-right', 712, 980),
        stemSprite: 'topStem',
        slice: [680, 825, 737, 1118],
        distalCap: { x: 697.5, y: 840, r: 13.0, dir: 'up' },
        afterStem: [{ kind: 'bone', index: 1 }],
      },
      // 1: Mid trunk
      {
        pivot: { x: 697.5, y: 840 },
        weight: 0.26,
        waveLag: 0.09,
        chainIndex: 0,
        normPos: normPt('bell-flower-right', 676, 695),
        stemSprite: 'topStem',
        slice: [635, 535, 718, 855],
        proximalCap: { x: 697.5, y: 840, r: 13.0, dir: 'up' },
        distalCap: { x: 651.0, y: 550, r: 13.5, dir: 'up' },
        beforeStem: [{ kind: 'bone', index: 2 }],
        afterStem: [{ kind: 'bone', index: 5 }],
      },
      // 2: Lower branch 0
      {
        pivot: { x: 677.5, y: 695 },
        weight: 0.28,
        waveLag: 0.16,
        chainIndex: 1,
        normPos: normPt('bell-flower-right', 605, 440),
        stemSprite: 'lowStem',
        slice: [545, 305, 692, 705],
        distalCap: { x: 566.0, y: 320, r: 14.5, dir: 'up' },
        afterStem: [{ kind: 'bone', index: 3 }],
      },
      // 3: Lower branch 1
      {
        pivot: { x: 566.0, y: 320 },
        weight: 0.34,
        waveLag: 0.25,
        chainIndex: 1,
        normPos: normPt('bell-flower-right', 485, 260),
        stemSprite: 'lowStem',
        slice: [395, 198, 588, 335],
        proximalCap: { x: 566.0, y: 320, r: 14.5, dir: 'up' },
        distalCap: { x: 410.0, y: 213.5, r: 13.0, dir: 'left' },
        afterStem: [{ kind: 'bone', index: 4 }],
      },
      // 4: Lower branch 2 -> lower bell
      {
        pivot: { x: 410.0, y: 213.5 },
        weight: 0.32,
        waveLag: 0.34,
        chainIndex: 1,
        normPos: normPt('bell-flower-right', 380, 230),
        stemSprite: 'lowStem',
        slice: [296, 198, 425, 295],
        proximalCap: { x: 410.0, y: 213.5, r: 13.0, dir: 'left' },
        afterStem: [{ kind: 'head', index: 0 }],
      },
      // 5: Top arch 0
      {
        pivot: { x: 651.0, y: 550 },
        weight: 0.24,
        waveLag: 0.15,
        chainIndex: 0,
        normPos: normPt('bell-flower-right', 605, 395),
        stemSprite: 'topStem',
        slice: [544, 225, 668, 565],
        proximalCap: { x: 651.0, y: 550, r: 13.5, dir: 'up' },
        distalCap: { x: 560.5, y: 240, r: 14.0, dir: 'up' },
        afterStem: [{ kind: 'bone', index: 6 }],
      },
      // 6: Top arch 1
      {
        pivot: { x: 560.5, y: 240 },
        weight: 0.26,
        waveLag: 0.24,
        chainIndex: 0,
        normPos: normPt('bell-flower-right', 490, 140),
        stemSprite: 'topStem',
        slice: [399, 0, 580, 255],
        proximalCap: { x: 560.5, y: 240, r: 14.0, dir: 'up' },
        distalCap: { x: 415.0, y: 39.5, r: 15.0, dir: 'left' },
        afterStem: [{ kind: 'bone', index: 7 }],
      },
      // 7: Top arch 2
      {
        pivot: { x: 415.0, y: 39.5 },
        weight: 0.28,
        waveLag: 0.32,
        chainIndex: 0,
        normPos: normPt('bell-flower-right', 335, 30),
        stemSprite: 'topStem',
        slice: [244, 0, 431, 110],
        proximalCap: { x: 415.0, y: 39.5, r: 15.0, dir: 'left' },
        distalCap: { x: 260.0, y: 21.0, r: 13.5, dir: 'left' },
        afterStem: [{ kind: 'bone', index: 8 }],
      },
      // 8: Top arch 3 -> upper bell
      {
        pivot: { x: 260.0, y: 21.0 },
        weight: 0.28,
        waveLag: 0.4,
        chainIndex: 0,
        normPos: normPt('bell-flower-right', 205, 50),
        stemSprite: 'topStem',
        slice: [127, 0, 276, 110],
        proximalCap: { x: 260.0, y: 21.0, r: 13.5, dir: 'left' },
        afterStem: [{ kind: 'head', index: 1 }],
      },
    ],
    leaves: [],
    heads: [
      {
        pivot: { x: 353.8, y: 246.5 },
        kind: 'pendulum',
        phaseOffset: 0.4,
        followGain: 1.1,
        parentBoneIndices: [0, 1, 2, 3, 4],
        normPos: normPt('bell-flower-right', 300, 360),
        layers: [
          { sprite: 'lowInner', shiftX: -2.8, shiftY: 1.4 },
          { sprite: 'lowOuter', shiftX: 1.8, shiftY: -0.9 },
        ],
      },
      {
        pivot: { x: 157.9, y: 79.3 },
        kind: 'pendulum',
        phaseOffset: 1.2,
        followGain: 1.15,
        parentBoneIndices: [0, 1, 5, 6, 7, 8],
        normPos: normPt('bell-flower-right', 110, 165),
        layers: [
          { sprite: 'topInner', shiftX: -2.4, shiftY: 1.2 },
          { sprite: 'topOuter', shiftX: 1.6, shiftY: -0.8 },
        ],
      },
    ],
  },

  'tulip-large': {
    ...PLANT_VIEWBOXES['tulip-large'],
    bones: [
      {
        pivot: { x: 540, y: 862 },
        weight: 0.14,
        waveLag: 0,
        chainIndex: 0,
        normPos: normPt('tulip-large', 535, 810),
        stemSprite: 'stem',
        slice: [233, 754, 549, 866],
        afterStem: [{ kind: 'bone', index: 1 }],
      },
      {
        pivot: { x: 531, y: 755 },
        weight: 0.2,
        waveLag: 0.08,
        chainIndex: 0,
        normPos: normPt('tulip-large', 522, 680),
        stemSprite: 'stem',
        slice: [233, 599, 549, 756],
        afterStem: [
          { kind: 'bone', index: 2 },
          { kind: 'leaf', index: 0 },
          { kind: 'leaf', index: 1 },
        ],
      },
      {
        pivot: { x: 512, y: 600 },
        weight: 0.22,
        waveLag: 0.16,
        chainIndex: 0,
        normPos: normPt('tulip-large', 490, 530),
        stemSprite: 'stem',
        slice: [233, 459, 549, 601],
        afterStem: [{ kind: 'bone', index: 3 }],
      },
      {
        pivot: { x: 462, y: 460 },
        weight: 0.24,
        waveLag: 0.24,
        chainIndex: 0,
        normPos: normPt('tulip-large', 425, 400),
        stemSprite: 'stem',
        slice: [350, 339, 505, 461],
        afterStem: [{ kind: 'bone', index: 4 }],
      },
      {
        pivot: { x: 378, y: 340 },
        weight: 0.26,
        waveLag: 0.32,
        chainIndex: 0,
        normPos: normPt('tulip-large', 320, 290),
        stemSprite: 'stem',
        slice: [233, 214, 405, 341],
        afterStem: [{ kind: 'head', index: 0 }],
      },
    ],
    leaves: [
      {
        sprite: 'leafRight',
        pivot: { x: 534, y: 758 },
        side: 1,
        phaseOffset: 0.6,
        normPos: normPt('tulip-large', 555, 695),
      },
      {
        sprite: 'leafLeft',
        pivot: { x: 528, y: 758 },
        side: -1,
        phaseOffset: 1.8,
        normPos: normPt('tulip-large', 430, 690),
      },
    ],
    heads: [
      {
        pivot: { x: 266.1, y: 252.1 },
        kind: 'upright',
        phaseOffset: 0.8,
        followGain: 1.05,
        parentBoneIndices: [0, 1, 2, 3, 4],
        normPos: normPt('tulip-large', 165, 175),
        petals: [
          { sprite: 'petal0', spreadSign: 0 },
          { sprite: 'petal1', spreadSign: 0.9 },
          { sprite: 'petal2', spreadSign: -0.9 },
          { sprite: 'petal3', spreadSign: -0.35 },
          { sprite: 'petal4', spreadSign: 1.05 },
          { sprite: 'petal5', spreadSign: -0.8 },
        ],
      },
    ],
  },

  'tulip-small': {
    ...PLANT_VIEWBOXES['tulip-small'],
    bones: [
      {
        pivot: { x: 134.7, y: 634 },
        weight: 0.16,
        waveLag: 0,
        chainIndex: 0,
        normPos: normPt('tulip-small', 145, 570),
        stemSprite: 'stem',
        slice: [87, 504, 168, 636],
        afterStem: [{ kind: 'bone', index: 1 }],
      },
      {
        pivot: { x: 153.3, y: 505 },
        weight: 0.24,
        waveLag: 0.08,
        chainIndex: 0,
        normPos: normPt('tulip-small', 155, 460),
        stemSprite: 'stem',
        slice: [87, 414, 168, 506],
        afterStem: [{ kind: 'bone', index: 2 }],
      },
      {
        pivot: { x: 156.7, y: 415 },
        weight: 0.3,
        waveLag: 0.16,
        chainIndex: 0,
        normPos: normPt('tulip-small', 150, 345),
        stemSprite: 'stem',
        slice: [87, 274, 168, 416],
        afterStem: [
          { kind: 'leaf', index: 0 },
          { kind: 'bone', index: 3 },
        ],
      },
      {
        pivot: { x: 143.9, y: 275 },
        weight: 0.34,
        waveLag: 0.25,
        chainIndex: 0,
        normPos: normPt('tulip-small', 128, 210),
        stemSprite: 'stem',
        slice: [87, 116, 168, 276],
        afterStem: [{ kind: 'head', index: 0 }],
      },
    ],
    leaves: [
      {
        sprite: 'leaf',
        pivot: { x: 151, y: 418 },
        side: -1,
        phaseOffset: 1.1,
        normPos: normPt('tulip-small', 120, 370),
      },
    ],
    heads: [
      {
        pivot: { x: 111.6, y: 148.3 },
        kind: 'upright',
        phaseOffset: 0.3,
        followGain: 1.1,
        parentBoneIndices: [0, 1, 2, 3],
        normPos: normPt('tulip-small', 98, 82),
        petals: [
          { sprite: 'petal0', spreadSign: 0 },
          { sprite: 'petal1', spreadSign: 0.9 },
          { sprite: 'petal2', spreadSign: -0.9 },
          { sprite: 'petal3', spreadSign: -0.25 },
          { sprite: 'petal4', spreadSign: 1.05 },
          { sprite: 'petal5', spreadSign: -0.95 },
        ],
      },
    ],
  },

  'daisy-center': {
    ...PLANT_VIEWBOXES['daisy-center'],
    bones: [
      {
        pivot: { x: 194.2, y: 598 },
        weight: 0.16,
        waveLag: 0,
        chainIndex: 0,
        normPos: normPt('daisy-center', 215, 550),
        stemSprite: 'stem',
        slice: [153, 499, 252, 606],
        afterStem: [{ kind: 'bone', index: 1 }],
      },
      {
        pivot: { x: 233.3, y: 500 },
        weight: 0.24,
        waveLag: 0.08,
        chainIndex: 0,
        normPos: normPt('daisy-center', 233, 460),
        stemSprite: 'stem',
        slice: [153, 424, 252, 501],
        afterStem: [
          { kind: 'leaf', index: 0 },
          { kind: 'bone', index: 2 },
        ],
      },
      {
        pivot: { x: 233.4, y: 425 },
        weight: 0.28,
        waveLag: 0.16,
        chainIndex: 0,
        normPos: normPt('daisy-center', 212, 370),
        stemSprite: 'stem',
        slice: [153, 319, 252, 426],
        afterStem: [{ kind: 'bone', index: 3 }],
      },
      {
        pivot: { x: 194.6, y: 320 },
        weight: 0.34,
        waveLag: 0.25,
        chainIndex: 0,
        normPos: normPt('daisy-center', 186, 265),
        stemSprite: 'stem',
        slice: [153, 185, 252, 321],
        afterStem: [{ kind: 'head', index: 0 }],
      },
    ],
    leaves: [
      {
        sprite: 'leaf',
        pivot: { x: 234, y: 500 },
        side: -1,
        phaseOffset: 0.7,
        normPos: normPt('daisy-center', 180, 460),
      },
    ],
    heads: [
      {
        pivot: { x: 187.1, y: 211.1 },
        kind: 'daisy',
        phaseOffset: 0.5,
        followGain: 1.0,
        parentBoneIndices: [0, 1, 2, 3],
        normPos: normPt('daisy-center', 176, 110),
        layers: [
          { sprite: 'headBack', shiftX: -2.6, shiftY: -1.6 },
          { sprite: 'headCenter', shiftX: 1.2, shiftY: 0.7 },
          { sprite: 'headFront', shiftX: 3.4, shiftY: 2.1 },
        ],
      },
    ],
  },
};

// ───────────────────────────────────────────────────────────────────────────
// Cached WebP Texture Loader
// ───────────────────────────────────────────────────────────────────────────

const textureCache = new Map<string, Promise<CanvasImageSource>>();

export function loadCanvasTexture(src: string): Promise<CanvasImageSource> {
  const existing = textureCache.get(src);
  if (existing) return existing;

  const promise = new Promise<CanvasImageSource>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') {
          await img.decode();
        }
        if (typeof createImageBitmap === 'function') {
          const bitmap = await createImageBitmap(img);
          resolve(bitmap);
          return;
        }
      } catch {
        // Fallback cleanly to HTMLImageElement
      }
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Failed to load botanical WebP texture: ${src}`));
    img.src = src;
  });

  textureCache.set(src, promise);
  return promise;
}

function getTextureSize(tex: CanvasImageSource): { width: number; height: number } {
  if (typeof HTMLImageElement !== 'undefined' && tex instanceof HTMLImageElement) {
    return { width: tex.naturalWidth || tex.width, height: tex.naturalHeight || tex.height };
  }
  if ('width' in tex && 'height' in tex) {
    return { width: Number(tex.width) || 0, height: Number(tex.height) || 0 };
  }
  return { width: 0, height: 0 };
}

/**
 * Bakes a repeating 256x256 noise texture with `soft-light` onto an asset's
 * opaque pixels once on load, preserving exact original alpha so grain never
 * bleeds onto background layers and incurs zero per-frame compositing cost.
 */
export async function bakeNoiseIntoTexture(
  tex: CanvasImageSource,
  noiseTex: CanvasImageSource,
  opacity: number
): Promise<CanvasImageSource> {
  const alpha = clamp(opacity, 0, 1);
  if (alpha <= 0) return tex;

  const { width, height } = getTextureSize(tex);
  if (width <= 0 || height <= 0) return tex;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return tex;

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = width;
  maskCanvas.height = height;
  const maskCtx = maskCanvas.getContext('2d');
  if (!maskCtx) return tex;

  const pattern = maskCtx.createPattern(noiseTex, 'repeat');
  if (!pattern) return tex;

  // 1. Tile repeating noise and clip strictly to the asset's alpha channel.
  maskCtx.fillStyle = pattern;
  maskCtx.fillRect(0, 0, width, height);
  maskCtx.globalCompositeOperation = 'destination-in';
  maskCtx.drawImage(tex, 0, 0, width, height);

  // 2. Composite masked noise onto the asset using soft-light for a luminous paper-grain feel.
  outCtx.drawImage(tex, 0, 0, width, height);
  outCtx.globalCompositeOperation = 'soft-light';
  outCtx.globalAlpha = alpha;
  outCtx.drawImage(maskCanvas, 0, 0, width, height);

  // 3. Restore exact original alpha on anti-aliased edges.
  outCtx.globalCompositeOperation = 'destination-in';
  outCtx.globalAlpha = 1;
  outCtx.drawImage(tex, 0, 0, width, height);

  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(outCanvas);
    } catch {
      // Fallback to offscreen canvas
    }
  }
  return outCanvas;
}

const bakedTextureCache = new Map<string, Promise<CanvasImageSource>>();

export function loadBakedCanvasTexture(
  src: string,
  noiseSrc: string,
  opacity: number
): Promise<CanvasImageSource> {
  const alpha = clamp(opacity, 0, 1);
  if (alpha <= 0) return loadCanvasTexture(src);

  const cacheKey = `${src}@${alpha.toFixed(3)}`;
  const existing = bakedTextureCache.get(cacheKey);
  if (existing) return existing;

  const promise = Promise.all([loadCanvasTexture(src), loadCanvasTexture(noiseSrc)]).then(
    ([tex, noiseTex]) => bakeNoiseIntoTexture(tex, noiseTex, alpha)
  );
  bakedTextureCache.set(cacheKey, promise);
  return promise;
}

export interface PointerFieldState {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  mode: 'repel' | 'attract';
  strength: number;
}

export interface PlantAnimOptions {
  meadowX: number;
  phaseSeed: number;
  windStrength: number;
  maxWindDeg: number;
  maxPointerDeg: number;
  interactionRadius?: number;
}

export interface PlantSim {
  id: BotanicalPlantId;
  spec: PlantRigSpec;
  atlas: PlantAtlas;
  options: PlantAnimOptions;
  boneSprings: SpringState[];
  boneAnglesRad: number[];
  headSprings: Array<{
    angle: SpringState;
    px: SpringState;
    py: SpringState;
    breath: SpringState;
  }>;
  headAnglesRad: number[];
  headOffsetsX: number[];
  headOffsetsY: number[];
  headBreathRad: number[];
  leafSprings: SpringState[];
  leafAnglesRad: number[];
  windScratch: WindSample;
}

const DEG_TO_RAD = Math.PI / 180;

export function createPlantSim(
  id: BotanicalPlantId,
  options: PlantAnimOptions,
  useHeroBaked = false
): PlantSim {
  const spec = RIG_SPECS[id];
  const atlas = useHeroBaked ? HERO_BAKED_ATLASES[id] : PLANT_ATLASES[id];
  return {
    id,
    spec,
    atlas,
    options,
    boneSprings: spec.bones.map(() => ({ value: 0, velocity: 0 })),
    boneAnglesRad: spec.bones.map(() => 0),
    headSprings: spec.heads.map(() => ({
      angle: { value: 0, velocity: 0 },
      px: { value: 0, velocity: 0 },
      py: { value: 0, velocity: 0 },
      breath: { value: 0, velocity: 0 },
    })),
    headAnglesRad: spec.heads.map(() => 0),
    headOffsetsX: spec.heads.map(() => 0),
    headOffsetsY: spec.heads.map(() => 0),
    headBreathRad: spec.heads.map(() => 0),
    leafSprings: spec.leaves.map(() => ({ value: 0, velocity: 0 })),
    leafAnglesRad: spec.leaves.map(() => 0),
    windScratch: { sway: 0, gust: 0, flutter: 0 },
  };
}

export function stepPlantSim(
  sim: PlantSim,
  rect: Rect2D,
  sceneViewportOffset: Point2D,
  pointer: PointerFieldState,
  time: number,
  dt: number
): void {
  const { spec, options, boneSprings, headSprings, leafSprings, windScratch } = sim;
  if (rect.width <= 0 || rect.height <= 0) return;

  const radius =
    options.interactionRadius && options.interactionRadius > 0
      ? options.interactionRadius
      : Math.max(150, Math.min(300, rect.height * 0.46));

  const viewLeft = sceneViewportOffset.x + rect.x;
  const viewTop = sceneViewportOffset.y + rect.y;

  // 1. Bones
  for (let i = 0; i < spec.bones.length; i++) {
    const bone = spec.bones[i];
    const spring = boneSprings[i];
    const wind = sampleOrganicWind(
      time - bone.waveLag,
      options.meadowX,
      options.phaseSeed + bone.chainIndex * 0.42,
      windScratch
    );

    let pointerAngle = 0;
    if (pointer.active && pointer.strength > 0.001) {
      const worldX = viewLeft + bone.normPos.x * rect.width;
      const worldY = viewTop + bone.normPos.y * rect.height;
      const imp = computeProximityImpulse(
        pointer.x,
        pointer.y,
        pointer.vx,
        pointer.vy,
        worldX,
        worldY,
        radius,
        pointer.mode
      );
      pointerAngle = (imp.x * 0.9 + imp.y * 0.25) * options.maxPointerDeg * pointer.strength;
    }

    const windAngle = wind.sway * options.maxWindDeg * options.windStrength;
    const target = (windAngle + pointerAngle) * bone.weight;
    const stiffness = 46 - bone.waveLag * 24;
    const damping = 7.4 - bone.waveLag * 2.2;
    const deg = stepSpring(spring, target, stiffness, damping, dt);
    sim.boneAnglesRad[i] = deg * DEG_TO_RAD;
  }

  // 2. Flower heads
  for (let i = 0; i < spec.heads.length; i++) {
    const head = spec.heads[i];
    const hs = headSprings[i];

    let chainAngleDeg = 0;
    let chainVelDeg = 0;
    for (let k = 0; k < head.parentBoneIndices.length; k++) {
      const bIdx = head.parentBoneIndices[k];
      chainAngleDeg += boneSprings[bIdx]?.value ?? 0;
      chainVelDeg += boneSprings[bIdx]?.velocity ?? 0;
    }

    const headWind = sampleOrganicWind(
      time - 0.34,
      options.meadowX,
      options.phaseSeed + head.phaseOffset,
      windScratch
    );

    let proxX = 0;
    let proxY = 0;
    let proxIntensity = 0;
    if (pointer.active && pointer.strength > 0.001) {
      const worldX = viewLeft + head.normPos.x * rect.width;
      const worldY = viewTop + head.normPos.y * rect.height;
      const imp = computeProximityImpulse(
        pointer.x,
        pointer.y,
        pointer.vx,
        pointer.vy,
        worldX,
        worldY,
        radius * 1.05,
        pointer.mode
      );
      proxX = imp.x * pointer.strength;
      proxY = imp.y * pointer.strength;
      proxIntensity = imp.intensity * pointer.strength;
    }

    let targetAngle = 0;
    let stiffness = 38;
    let damping = 5.4;

    if (head.kind === 'pendulum') {
      targetAngle =
        (-chainAngleDeg * 0.42 -
          chainVelDeg * 0.16 +
          headWind.sway * 2.4 * options.windStrength +
          proxX * 6.8) *
        head.followGain;
      stiffness = 30;
      damping = 4.4;
    } else if (head.kind === 'daisy') {
      targetAngle =
        (chainAngleDeg * 0.22 -
          chainVelDeg * 0.13 +
          headWind.gust * 1.6 * options.windStrength +
          proxX * 5.8) *
        head.followGain;
      stiffness = 40;
      damping = 5.6;
    } else {
      targetAngle =
        (chainAngleDeg * 0.28 -
          chainVelDeg * 0.14 +
          headWind.gust * 1.8 * options.windStrength +
          proxX * 6.4) *
        head.followGain;
      stiffness = 40;
      damping = 5.8;
    }

    const headDeg = stepSpring(hs.angle, targetAngle, stiffness, damping, dt);
    sim.headAnglesRad[i] = headDeg * DEG_TO_RAD;

    if (head.layers) {
      const targetPx = proxX * 1.15 + headWind.sway * 0.45 * options.windStrength;
      const targetPy = proxY * 0.9 + headDeg * 0.08;
      sim.headOffsetsX[i] = stepSpring(hs.px, targetPx, 48, 7.2, dt);
      sim.headOffsetsY[i] = stepSpring(hs.py, targetPy, 48, 7.2, dt);
    }

    if (head.petals) {
      const targetBreath =
        (headWind.flutter * 0.65 + headWind.sway * 0.45) * options.windStrength +
        proxIntensity * 1.45;
      sim.headBreathRad[i] = stepSpring(hs.breath, targetBreath, 36, 5.8, dt) * DEG_TO_RAD;
    }
  }

  // 3. Leaves
  for (let i = 0; i < spec.leaves.length; i++) {
    const leaf = spec.leaves[i];
    const ls = leafSprings[i];
    const leafWind = sampleOrganicWind(
      time - 0.12,
      options.meadowX,
      options.phaseSeed + leaf.phaseOffset,
      windScratch
    );

    let leafProxAngle = 0;
    if (pointer.active && pointer.strength > 0.001) {
      const worldX = viewLeft + leaf.normPos.x * rect.width;
      const worldY = viewTop + leaf.normPos.y * rect.height;
      const imp = computeProximityImpulse(
        pointer.x,
        pointer.y,
        pointer.vx,
        pointer.vy,
        worldX,
        worldY,
        radius * 0.85,
        pointer.mode
      );
      leafProxAngle = (imp.x * 0.85 + imp.y * 0.5 * leaf.side) * 7.5 * pointer.strength;
    }

    const leafTarget =
      (leafWind.flutter * 2.1 + leafWind.sway * 1.8 * leaf.side) * options.windStrength +
      leafProxAngle;
    sim.leafAnglesRad[i] = stepSpring(ls, leafTarget, 54, 5.8, dt) * DEG_TO_RAD;
  }
}

// ───────────────────────────────────────────────────────────────────────────
// Pure 2D Canvas Drawing Helpers (Zero clip(), Zero Allocations)
// ───────────────────────────────────────────────────────────────────────────

function drawSpriteFull(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  frame: SpriteFrame
): void {
  ctx.drawImage(
    img,
    frame.ax,
    frame.ay,
    frame.aw,
    frame.ah,
    frame.svgX,
    frame.svgY,
    frame.svgW,
    frame.svgH
  );
}

function drawSpriteSlice(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  frame: SpriteFrame,
  slice: [number, number, number, number]
): void {
  const cx0 = Math.max(frame.svgX, slice[0]);
  const cy0 = Math.max(frame.svgY, slice[1]);
  const cx1 = Math.min(frame.svgX + frame.svgW, slice[2]);
  const cy1 = Math.min(frame.svgY + frame.svgH, slice[3]);
  const w = cx1 - cx0;
  const h = cy1 - cy0;
  if (w <= 0 || h <= 0) return;

  const sx = frame.ax + (cx0 - frame.svgX);
  const sy = frame.ay + (cy0 - frame.svgY);
  ctx.drawImage(img, sx, sy, w, h, cx0, cy0, w, h);
}

function drawChild(
  ctx: CanvasRenderingContext2D,
  sim: PlantSim,
  img: CanvasImageSource,
  child: ChildDraw
): void {
  const { spec, atlas } = sim;

  if (child.kind === 'bone') {
    drawBone(ctx, sim, img, child.index);
    return;
  }

  if (child.kind === 'leaf') {
    const leaf = spec.leaves[child.index];
    const frame = atlas.sprites[leaf.sprite];
    if (!frame) return;
    const rad = sim.leafAnglesRad[child.index];
    ctx.save();
    if (Math.abs(rad) > 0.0001) {
      ctx.translate(leaf.pivot.x, leaf.pivot.y);
      ctx.rotate(rad);
      ctx.translate(-leaf.pivot.x, -leaf.pivot.y);
    }
    drawSpriteFull(ctx, img, frame);
    ctx.restore();
    return;
  }

  // Head
  const head = spec.heads[child.index];
  const rad = sim.headAnglesRad[child.index];
  ctx.save();
  if (Math.abs(rad) > 0.0001) {
    ctx.translate(head.pivot.x, head.pivot.y);
    ctx.rotate(rad);
    ctx.translate(-head.pivot.x, -head.pivot.y);
  }

  if (head.layers) {
    const px = sim.headOffsetsX[child.index];
    const py = sim.headOffsetsY[child.index];
    for (let i = 0; i < head.layers.length; i++) {
      const layer = head.layers[i];
      const frame = atlas.sprites[layer.sprite];
      if (!frame) continue;
      const dx = px * layer.shiftX;
      const dy = py * layer.shiftY;
      if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
        ctx.save();
        ctx.translate(dx, dy);
        drawSpriteFull(ctx, img, frame);
        ctx.restore();
      } else {
        drawSpriteFull(ctx, img, frame);
      }
    }
  }

  if (head.petals) {
    const breath = sim.headBreathRad[child.index];
    for (let i = 0; i < head.petals.length; i++) {
      const petal = head.petals[i];
      const frame = atlas.sprites[petal.sprite];
      if (!frame) continue;
      const pRad = breath * petal.spreadSign;
      if (Math.abs(pRad) > 0.0001) {
        ctx.save();
        ctx.translate(head.pivot.x, head.pivot.y);
        ctx.rotate(pRad);
        ctx.translate(-head.pivot.x, -head.pivot.y);
        drawSpriteFull(ctx, img, frame);
        ctx.restore();
      } else {
        drawSpriteFull(ctx, img, frame);
      }
    }
  }

  ctx.restore();
}

function applyJointCapClip(
  ctx: CanvasRenderingContext2D,
  cap: JointCap,
  isProximal: boolean,
  bounds: [number, number, number, number]
): void {
  const [x0, y0, x1, y1] = bounds;
  ctx.beginPath();
  if (cap.dir === 'up') {
    if (isProximal) {
      ctx.rect(x0, y0, x1 - x0, cap.y - y0);
    } else {
      ctx.rect(x0, cap.y, x1 - x0, y1 - cap.y);
    }
  } else if (cap.dir === 'right') {
    if (isProximal) {
      ctx.rect(cap.x, y0, x1 - cap.x, y1 - y0);
    } else {
      ctx.rect(x0, y0, cap.x - x0, y1 - y0);
    }
  } else {
    if (isProximal) {
      ctx.rect(x0, y0, cap.x - x0, y1 - y0);
    } else {
      ctx.rect(cap.x, y0, x1 - cap.x, y1 - y0);
    }
  }
  ctx.moveTo(cap.x + cap.r, cap.y);
  ctx.arc(cap.x, cap.y, cap.r, 0, Math.PI * 2, false);
  ctx.clip();
}

function drawBone(
  ctx: CanvasRenderingContext2D,
  sim: PlantSim,
  img: CanvasImageSource,
  boneIndex: number
): void {
  const bone = sim.spec.bones[boneIndex];
  const rad = sim.boneAnglesRad[boneIndex];
  const hasRot = Math.abs(rad) > 0.0001;

  if (hasRot) {
    ctx.save();
    ctx.translate(bone.pivot.x, bone.pivot.y);
    ctx.rotate(rad);
    ctx.translate(-bone.pivot.x, -bone.pivot.y);
  }

  if (bone.beforeStem) {
    for (let i = 0; i < bone.beforeStem.length; i++) {
      drawChild(ctx, sim, img, bone.beforeStem[i]);
    }
  }

  const bakedFrame = sim.atlas.sprites[`bone${boneIndex}`];
  if (bakedFrame) {
    drawSpriteFull(ctx, img, bakedFrame);
  } else {
    const frame = sim.atlas.sprites[bone.stemSprite];
    if (frame) {
      const hasCaps = Boolean(bone.proximalCap || bone.distalCap);
      const hasAlign = Boolean(bone.spriteAlign);
      if (hasCaps || hasAlign) {
        ctx.save();
        if (hasCaps) {
          const bounds: [number, number, number, number] = [
            bone.slice[0] - 20,
            bone.slice[1] - 20,
            bone.slice[2] + 20,
            bone.slice[3] + 20,
          ];
          if (bone.proximalCap) applyJointCapClip(ctx, bone.proximalCap, true, bounds);
          if (bone.distalCap) applyJointCapClip(ctx, bone.distalCap, false, bounds);
        }
        if (bone.spriteAlign) {
          const a = bone.spriteAlign;
          ctx.translate(a.cx, a.cy);
          ctx.rotate(a.rad);
          ctx.translate(-a.cx, -a.cy);
        }
        drawSpriteSlice(ctx, img, frame, bone.slice);
        ctx.restore();
      } else {
        drawSpriteSlice(ctx, img, frame, bone.slice);
      }
    }
  }

  if (bone.afterStem) {
    for (let i = 0; i < bone.afterStem.length; i++) {
      drawChild(ctx, sim, img, bone.afterStem[i]);
    }
  }

  if (hasRot) {
    ctx.restore();
  }
}

/**
 * Renders an articulated botanical plant into `rect` on the target 2D canvas.
 */
export function drawPlantOnCanvas(
  ctx: CanvasRenderingContext2D,
  sim: PlantSim,
  atlasImg: CanvasImageSource,
  rect: Rect2D
): void {
  if (rect.width <= 0 || rect.height <= 0) return;

  const scaleX = rect.width / sim.spec.width;
  const scaleY = rect.height / sim.spec.height;

  ctx.save();
  ctx.translate(rect.x, rect.y);
  ctx.scale(scaleX, scaleY);
  drawBone(ctx, sim, atlasImg, 0);
  ctx.restore();
}
