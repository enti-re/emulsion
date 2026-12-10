import { Skia, type SkRuntimeEffect } from '@shopify/react-native-skia'
import type { FilmStock } from './stocks'

/**
 * The film engine: one Skia shader that turns a camera image into a film look.
 * It runs on the GPU for the live preview and again at full resolution when a
 * photo is developed, so what you see is what you get.
 *
 * Order of operations (roughly how film behaves):
 *   linearise → exposure → white balance → halation → tone curve →
 *   saturation → split toning → mono → fade → vignette → grain
 *
 * The uniform order below must match `packUniforms` exactly.
 */
export const FILM_SKSL = `
uniform shader image;

uniform float2 uResolution;
uniform float uTime;
uniform float uExposure;
uniform float uContrast;
uniform float uSaturation;
uniform float uTemperature;
uniform float uTint;
uniform float3 uShadowTint;
uniform float3 uHighlightTint;
uniform float uFade;
uniform float uMono;
uniform float uGrain;
uniform float uGrainSize;
uniform float uHalation;
uniform float3 uHalationColor;
uniform float uVignette;

float luma(float3 c) {
  return dot(c, float3(0.2126, 0.7152, 0.0722));
}

float hash(float2 p) {
  p = fract(p * float2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

half4 main(float2 xy) {
  float3 c = image.eval(xy).rgb;

  // 1. Work in (approximately) linear light, like exposure on film.
  float3 lin = pow(max(c, float3(0.0)), float3(2.2));
  lin *= exp2(uExposure);

  // 2. White balance: warm/cool and green/magenta.
  lin *= float3(
    1.0 + 0.12 * uTemperature + 0.04 * uTint,
    1.0 - 0.08 * uTint,
    1.0 - 0.12 * uTemperature + 0.04 * uTint
  );

  // 3. Halation: light scattering back through the film base creates a
  //    warm glow around bright highlights. Sample a ring of neighbours.
  //    Two rings (near + far) give a soft falloff without a blur pass.
  if (uHalation > 0.001) {
    float radius = 0.012 * min(uResolution.x, uResolution.y);
    float glow = 0.0;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.7853982;
      float2 dir = float2(cos(a), sin(a));
      glow += smoothstep(0.72, 1.0, luma(image.eval(xy + dir * radius).rgb));
      glow += 0.6 * smoothstep(0.72, 1.0, luma(image.eval(xy + dir * radius * 2.4).rgb));
    }
    glow /= 12.8;
    // The glow shows most on the darker side of an edge, not on the highlight itself.
    float self = 1.0 - smoothstep(0.6, 1.0, luma(c));
    lin += uHalationColor * glow * self * uHalation * 0.9;
  }

  // 4. Back to display space, then a film-like S-curve.
  float3 g = clamp(pow(lin, float3(1.0 / 2.2)), 0.0, 1.0);
  float3 s = g * g * (3.0 - 2.0 * g);
  g = mix(g, s, uContrast);

  // 5. Saturation.
  float l = luma(g);
  g = mix(float3(l), g, uSaturation);

  // 6. Split toning: colour in the shadows and highlights separately.
  g += uShadowTint * (1.0 - smoothstep(0.0, 0.55, l));
  g += uHighlightTint * smoothstep(0.45, 1.0, l);

  // 7. Black and white stocks.
  g = mix(g, float3(luma(g)), uMono);

  // 8. Fade: lifted blacks and slightly softened whites.
  g = g * (1.0 - uFade * 1.3) + uFade;

  // 9. Vignette.
  float2 uv = xy / uResolution - 0.5;
  g *= 1.0 - uVignette * smoothstep(0.35, 0.95, length(uv) * 1.25);

  // 10. Grain: strongest in the midtones, like real silver grain.
  float2 cell = floor(xy / uGrainSize);
  float n = hash(cell + fract(uTime) * 97.0) - 0.5;
  float mid = 1.0 - abs(luma(g) * 2.0 - 1.0);
  g += n * uGrain * (0.35 + 0.65 * mid);

  return half4(half3(clamp(g, 0.0, 1.0)), 1.0);
}
`

const effect = Skia.RuntimeEffect.Make(FILM_SKSL)
if (effect == null) {
  throw new Error('Film shader failed to compile')
}
export const FILM_EFFECT: SkRuntimeEffect = effect

/**
 * Flattens a stock into the uniform array the shader expects.
 * Runs on the camera thread too, so it must be a worklet.
 */
export function packUniforms(
  stock: FilmStock,
  width: number,
  height: number,
  time: number,
): number[] {
  'worklet'
  // Keep grain the same visual size on a small preview and a 12 MP photo.
  const grainScale = Math.max(1, Math.min(width, height) / 1080)
  return [
    width,
    height,
    time,
    stock.exposure,
    stock.contrast,
    stock.saturation,
    stock.temperature,
    stock.tint,
    stock.shadowTint[0],
    stock.shadowTint[1],
    stock.shadowTint[2],
    stock.highlightTint[0],
    stock.highlightTint[1],
    stock.highlightTint[2],
    stock.fade,
    stock.mono,
    stock.grain,
    stock.grainSize * grainScale,
    stock.halation,
    stock.halationColor[0],
    stock.halationColor[1],
    stock.halationColor[2],
    stock.vignette,
  ]
}
