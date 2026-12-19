export type VitaliaShaderVariant =
  | "organic-bloom"
  | "flowing-folds"
  | "living-waves"
  | "liquid-ribbons";

export type VitaliaShaderPaletteId =
  | "monochrome-violet"
  | "warm-cool-duo"
  | "glacial-duo"
  | "monochrome-coral"
  | "dreamy-pastel-neon"
  | "intense-blue"
  | "white"
  | "white-dark";

export interface VitaliaShaderPalette {
  id: VitaliaShaderPaletteId;
  name: string;
  /** [deep/shadow, cool/primary, accent/mid, warm/highlight, light/cream] as 0-255 RGB */
  colors: [
    [number, number, number],
    [number, number, number],
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ];
}

export const VITALIA_SHADER_PALETTES: Record<
  VitaliaShaderPaletteId,
  VitaliaShaderPalette
> = {
  "monochrome-violet": {
    id: "monochrome-violet",
    name: "Monochrome Violet",
    colors: [
      [88, 62, 205], // deep periwinkle-indigo
      [130, 60, 202], // rich violet
      [176, 58, 198], // vivid orchid-magenta
      [226, 136, 224], // soft orchid-pink
      [255, 250, 245], // glowing ivory-white
    ],
  },
  "warm-cool-duo": {
    id: "warm-cool-duo",
    name: "Warm & Cool Duo",
    colors: [
      [88, 42, 185], // deep violet
      [148, 56, 205], // rich orchid-violet
      [232, 92, 92], // coral-tangerine bridge
      [255, 134, 52], // vivid warm orange
      [255, 248, 240], // warm ivory-white
    ],
  },
  "glacial-duo": {
    id: "glacial-duo",
    name: "Glacial Duo",
    colors: [
      [88, 62, 205], // deep periwinkle-indigo
      [70, 148, 205], // cerulean-periwinkle
      [52, 214, 204], // luminous aqua-turquoise
      [168, 240, 234], // misty aqua-white
      [255, 250, 245], // glowing ivory-white
    ],
  },
  "monochrome-coral": {
    id: "monochrome-coral",
    name: "Monochrome Coral",
    colors: [
      [152, 52, 34], // deep terracotta-coral
      [226, 78, 46], // rich coral-vermilion
      [255, 110, 66], // vivid warm coral
      [255, 166, 124], // soft coral-peach
      [255, 250, 244], // warm ivory-white
    ],
  },
  "dreamy-pastel-neon": {
    id: "dreamy-pastel-neon",
    name: "Dreamy Pastel Neon",
    colors: [
      [88, 52, 196], // deep violet
      [136, 72, 216], // vivid violet
      [48, 196, 204], // luminous turquoise
      [124, 236, 226], // bright mint-turquoise
      [246, 254, 255], // crisp ice-white
    ],
  },
  "intense-blue": {
    id: "intense-blue",
    name: "Intense Blue",
    colors: [
      [28, 48, 168], // deep royal blue
      [46, 96, 235], // vivid electric blue
      [72, 150, 255], // bright azure
      [120, 205, 255], // luminous sky
      [244, 250, 255], // icy white
    ],
  },
  white: {
    id: "white",
    name: "White",
    colors: [
      [196, 192, 186], // warm stone shadow
      [218, 214, 208], // soft greige
      [232, 229, 224], // light warm grey
      [242, 240, 236], // warm off-white
      [250, 249, 247], // near-white ivory
    ],
  },
  "white-dark": {
    id: "white-dark",
    name: "White Dark",
    colors: [
      [0, 0, 0],  // pure black
      [4, 4, 5],  // near-black
      [9, 9, 11], // faint dark
      [16, 16, 19], // dim dark
      [24, 24, 28], // subtle dark highlight
    ],
  },
};

export const VITALIA_SHADER_PALETTE_IDS = Object.keys(
  VITALIA_SHADER_PALETTES,
) as VitaliaShaderPaletteId[];

const rgba = (color: [number, number, number], alpha: number) =>
  `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`;

/**
 * Palette-aware static fallback used when a surface cannot own a live WebGL
 * context (low-end devices, context budget exhausted, reduced motion, or
 * offscreen static shaders). The composition mirrors each preset's focal
 * point so the shader keeps its identity even without animation.
 */
export function buildPaletteFallbackGradient(
  paletteId: VitaliaShaderPaletteId,
  variant: VitaliaShaderVariant,
): string {
  const palette =
    VITALIA_SHADER_PALETTES[paletteId] ??
    VITALIA_SHADER_PALETTES['warm-cool-duo'];
  const [deep, cool, accent, warm, light] = palette.colors;

  switch (variant) {
    case 'flowing-folds':
      return `linear-gradient(130deg, ${rgba(light, 0.96)} 0%, ${rgba(cool, 0.62)} 24%, ${rgba(accent, 0.55)} 50%, ${rgba(warm, 0.62)} 74%, ${rgba(light, 0.94)} 100%)`;
    case 'living-waves':
      return `radial-gradient(ellipse 75% 65% at 50% 52%, ${rgba(light, 0.96)} 0%, ${rgba(warm, 0.72)} 26%, ${rgba(accent, 0.55)} 52%, ${rgba(cool, 0.7)} 78%, ${rgba(deep, 0.92)} 100%)`;
    case 'liquid-ribbons':
      return `linear-gradient(145deg, ${rgba(light, 0.96)} 0%, ${rgba(accent, 0.5)} 32%, ${rgba(cool, 0.45)} 58%, ${rgba(warm, 0.58)} 82%, ${rgba(light, 0.92)} 100%)`;
    case 'organic-bloom':
    default:
      return `radial-gradient(circle at 50% 46%, ${rgba(light, 0.95)} 0%, ${rgba(warm, 0.68)} 22%, ${rgba(accent, 0.58)} 48%, ${rgba(cool, 0.56)} 72%, ${rgba(deep, 0.9)} 100%)`;
  }
}

export interface VitaliaShaderPreset {
  id: VitaliaShaderVariant;
  name: string;
  subtitle: string;
  fallbackGradient: string;
}

export const VITALIA_SHADER_PRESETS: Record<
  VitaliaShaderVariant,
  VitaliaShaderPreset
> = {
  "organic-bloom": {
    id: "organic-bloom",
    name: "Organic Bloom",
    subtitle: "Oversized radial petals with luminous subsurface glow",
    fallbackGradient:
      "radial-gradient(circle at 50% 46%, rgba(255, 245, 232, 0.9) 0%, rgba(245, 107, 112, 0.65) 28%, rgba(194, 61, 179, 0.55) 52%, rgba(56, 209, 201, 0.5) 76%, rgba(107, 112, 230, 0.85) 100%)",
  },
  "flowing-folds": {
    id: "flowing-folds",
    name: "Flowing Folds",
    subtitle:
      "Thick sculptural silk folds with progressive depth and luminous highlights",
    fallbackGradient:
      "linear-gradient(130deg, rgba(252, 246, 244, 0.96) 0%, rgba(170, 205, 220, 0.55) 22%, rgba(130, 95, 185, 0.52) 48%, rgba(220, 150, 140, 0.58) 72%, rgba(252, 236, 220, 0.94) 100%)",
  },
  "living-waves": {
    id: "living-waves",
    name: "Living Waves",
    subtitle: "Meditative lotus chalice cradling a warm central glow",
    fallbackGradient:
      "radial-gradient(ellipse 75% 65% at 50% 52%, rgba(255, 245, 232, 0.95) 0%, rgba(250, 153, 87, 0.7) 26%, rgba(56, 209, 201, 0.55) 52%, rgba(107, 112, 230, 0.75) 78%, rgba(117, 41, 184, 0.9) 100%)",
  },
  "liquid-ribbons": {
    id: "liquid-ribbons",
    name: "Liquid Ribbons",
    subtitle: "Curving diagonal silk grooves dissolving into mist",
    fallbackGradient:
      "linear-gradient(145deg, rgba(252, 251, 253, 0.96) 0%, rgba(88, 175, 189, 0.42) 32%, rgba(123, 70, 184, 0.40) 58%, rgba(244, 162, 97, 0.52) 82%, rgba(252, 251, 253, 0.92) 100%)",
  },
};

export interface VitaliaShaderSources {
  vertex: string;
  fragment: string;
}

const sourceCache = new Map<VitaliaShaderVariant, Promise<VitaliaShaderSources>>();

/**
 * Loads GLSL common utilities once and only the requested shader preset body on demand.
 */
export function loadVitaliaShaderSources(
  variant: VitaliaShaderVariant,
): Promise<VitaliaShaderSources> {
  const cached = sourceCache.get(variant);
  if (cached) return cached;

  const promise = (async () => {
    const commonPromise = import("./common.glsl");
    let bodyPromise: Promise<string>;
    switch (variant) {
      case "flowing-folds":
        bodyPromise = import("./flowing-folds.glsl").then((m) => m.FLOWING_FOLDS_BODY);
        break;
      case "living-waves":
        bodyPromise = import("./living-waves.glsl").then((m) => m.LIVING_WAVES_BODY);
        break;
      case "liquid-ribbons":
        bodyPromise = import("./liquid-ribbons.glsl").then((m) => m.LIQUID_RIBBONS_BODY);
        break;
      case "organic-bloom":
      default:
        bodyPromise = import("./organic-bloom.glsl").then((m) => m.ORGANIC_BLOOM_BODY);
        break;
    }
    const [{ GLSL_COMMON, VERTEX_SHADER }, body] = await Promise.all([
      commonPromise,
      bodyPromise,
    ]);
    return {
      vertex: VERTEX_SHADER,
      fragment: `${GLSL_COMMON}\n${body}`,
    };
  })();

  sourceCache.set(variant, promise);
  return promise;
}

export const VITALIA_SHADER_VARIANTS = Object.keys(
  VITALIA_SHADER_PRESETS,
) as VitaliaShaderVariant[];
