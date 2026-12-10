/**
 * Film stocks: each stock is a set of numbers fed into the film shader.
 * The names are original to this app; they describe a character, not a
 * real-world film product.
 */

export type RGB = [number, number, number]

export interface FilmStock {
  id: string
  name: string
  /** Short line shown under the name in the picker. */
  note: string
  /** Swatch colour for the picker chip. */
  swatch: string
  /** Exposure shift in stops (EV). */
  exposure: number
  /** S-curve strength, 0 (flat) to 1 (very punchy). */
  contrast: number
  /** 1 = unchanged, 0 = grey, >1 = more colour. */
  saturation: number
  /** -1 cool … +1 warm. */
  temperature: number
  /** -1 green … +1 magenta. */
  tint: number
  /** Colour added to the shadows (small values, about -0.05…0.05). */
  shadowTint: RGB
  /** Colour added to the highlights. */
  highlightTint: RGB
  /** Lifts the blacks, 0…0.15. */
  fade: number
  /** 1 = black and white. */
  mono: number
  /** Grain strength, 0…0.15. */
  grain: number
  /** Grain clump size in pixels at 1080p. */
  grainSize: number
  /** Glow around bright highlights, 0…1. */
  halation: number
  halationColor: RGB
  /** Darkens the corners, 0…0.6. */
  vignette: number
}

export const STOCKS: FilmStock[] = [
  {
    id: 'clean',
    name: 'Clean',
    note: 'No film',
    swatch: '#d9d9d9',
    exposure: 0,
    contrast: 0,
    saturation: 1,
    temperature: 0,
    tint: 0,
    shadowTint: [0, 0, 0],
    highlightTint: [0, 0, 0],
    fade: 0,
    mono: 0,
    grain: 0,
    grainSize: 1,
    halation: 0,
    halationColor: [1, 0.35, 0.15],
    vignette: 0,
  },
  {
    id: 'golden-200',
    name: 'Golden 200',
    note: 'Warm skin, soft highlights',
    swatch: '#e7b46a',
    exposure: 0.1,
    contrast: 0.35,
    saturation: 1.05,
    temperature: 0.35,
    tint: 0.05,
    shadowTint: [0.0, 0.01, 0.03],
    highlightTint: [0.04, 0.02, -0.01],
    fade: 0.04,
    mono: 0,
    grain: 0.05,
    grainSize: 1.6,
    halation: 0.35,
    halationColor: [1.0, 0.38, 0.16],
    vignette: 0.25,
  },
  {
    id: 'tungsten-800',
    name: 'Tungsten 800',
    note: 'Night streets, red glow',
    swatch: '#3f7f8c',
    exposure: 0.05,
    contrast: 0.5,
    saturation: 0.92,
    temperature: -0.45,
    tint: 0.05,
    shadowTint: [-0.01, 0.03, 0.05],
    highlightTint: [0.05, 0.02, -0.01],
    fade: 0.03,
    mono: 0,
    grain: 0.08,
    grainSize: 2.0,
    halation: 0.7,
    halationColor: [1.0, 0.25, 0.1],
    vignette: 0.35,
  },
  {
    id: 'coast-400',
    name: 'Coast 400',
    note: 'Faded pastels, airy',
    swatch: '#9cc6c2',
    exposure: 0.15,
    contrast: 0.15,
    saturation: 0.85,
    temperature: 0.1,
    tint: -0.03,
    shadowTint: [0.0, 0.02, 0.02],
    highlightTint: [0.02, 0.0, 0.02],
    fade: 0.08,
    mono: 0,
    grain: 0.06,
    grainSize: 1.8,
    halation: 0.2,
    halationColor: [1.0, 0.45, 0.25],
    vignette: 0.15,
  },
  {
    id: 'slide-100',
    name: 'Slide 100',
    note: 'Deep blues, punchy colour',
    swatch: '#3d5fc4',
    exposure: -0.15,
    contrast: 0.65,
    saturation: 1.3,
    temperature: 0.05,
    tint: 0.0,
    shadowTint: [-0.01, -0.005, 0.02],
    highlightTint: [0.01, 0.01, 0.0],
    fade: 0.0,
    mono: 0,
    grain: 0.03,
    grainSize: 1.2,
    halation: 0.15,
    halationColor: [1.0, 0.35, 0.15],
    vignette: 0.3,
  },
  {
    id: 'silver-400',
    name: 'Silver 400',
    note: 'Black and white, gritty',
    swatch: '#6b6b6b',
    exposure: 0.05,
    contrast: 0.6,
    saturation: 1,
    temperature: 0,
    tint: 0,
    shadowTint: [0, 0, 0],
    highlightTint: [0, 0, 0],
    fade: 0.03,
    mono: 1,
    grain: 0.1,
    grainSize: 2.2,
    halation: 0,
    halationColor: [1, 1, 1],
    vignette: 0.3,
  },
]

export const DEFAULT_STOCK = STOCKS[1]
