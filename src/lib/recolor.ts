import type { FinishMode } from '../types';
import { hexToRgb, hslToRgb, rgbToHsl, type RGB } from './color';

export interface RecolorPixelOptions {
  /** Original pixel RGB (0..255) from the primed/unpainted mini photo */
  srcR: number;
  srcG: number;
  srcB: number;
  /** Target real miniature paint RGB (0..255) */
  targetR: number;
  targetG: number;
  targetB: number;
  /** 0..1 coverage/opacity (e.g. 0.45 = Contrast glaze, 0.85 = Base coat) */
  coverage: number;
  finish: FinishMode;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * Luminance-preserving recolor for a single pixel on a primed/unpainted mini.
 * Keeps the original photo's zenithal highlights, midtones, and crevice shadows
 * while infusing the target paint's hue, saturation, and finish behavior.
 */
export function recolorPixel(opts: RecolorPixelOptions): RGB {
  const { srcR, srcG, srcB, targetR, targetG, targetB, coverage, finish } = opts;
  const cov = clamp01(coverage);
  if (cov <= 0) {
    return { r: srcR, g: srcG, b: srcB };
  }

  // Perceptual luminance of the primed/unpainted photo pixel (0..1)
  const srcLum = clamp01((0.2126 * srcR + 0.7152 * srcG + 0.0722 * srcB) / 255);
  const targetHsl = rgbToHsl({ r: targetR, g: targetG, b: targetB });

  // Target lightness acts as a gentle tint anchor, while srcLum drives shading order.
  // A neutral mid-gray primed pixel (~0.50) maps closely to the paint's true lightness,
  // while shadows stay dark and zenithal highlights stay bright.
  let outL: number;
  let outS: number;

  if (finish === 'metallic') {
    // Metallic paints have stronger specular contrast: deeper shadows & bright highlights
    const centered = srcLum - 0.5;
    const contrasted = clamp01(0.5 + centered * 1.38);
    // Specular sheen kicks in on brightest zenithal planes
    const specular = Math.pow(clamp01((srcLum - 0.62) / 0.38), 1.8) * 0.32;
    const baseL =
      contrasted < 0.5
        ? 2 * contrasted * targetHsl.l
        : targetHsl.l + (2 * contrasted - 1) * (1 - targetHsl.l);
    outL = clamp01(baseL * 0.85 + contrasted * 0.15 + specular);
    // Specular highlights desaturate slightly like real metal flake
    outS = clamp01(targetHsl.s * (1 - specular * 1.35));
  } else if (finish === 'wash') {
    // Wash / Glaze pools pigment in recesses & midtones, leaving raised highlights airy
    const recessWeight = clamp01(1 - Math.pow(srcLum, 1.45));
    const washDarken = 1 - recessWeight * 0.42 * cov;
    const blendedL = srcLum * (0.55 + 0.45 * targetHsl.l) * washDarken;
    outL = clamp01(blendedL);
    outS = clamp01(targetHsl.s * (0.35 + 0.65 * recessWeight));
  } else {
    // Matte acrylic paint: soft-light / luminance-preserving curve.
    // Preserves monotonic shadow -> midtone -> highlight ordering strictly.
    const modulatedL =
      srcLum < 0.5
        ? 2 * srcLum * targetHsl.l
        : targetHsl.l + (2 * srcLum - 1) * (1 - targetHsl.l);
    // Blend between pure source luminance (glaze) and target-modulated luminance (opaque)
    outL = clamp01(srcLum * (1 - 0.72 * cov) + modulatedL * (0.72 * cov));
    // Deep shadows & extreme speculars naturally carry slightly less chroma
    const chromaEnvelope = 0.65 + 0.35 * Math.sin(srcLum * Math.PI);
    outS = clamp01(targetHsl.s * chromaEnvelope);
  }

  const painted = hslToRgb({ h: targetHsl.h, s: outS, l: outL });

  // Mix painted result with original photo by coverage
  const effAlpha = finish === 'wash' ? cov * 0.85 : cov;
  return {
    r: clamp255(srcR * (1 - effAlpha) + painted.r * effAlpha),
    g: clamp255(srcG * (1 - effAlpha) + painted.g * effAlpha),
    b: clamp255(srcB * (1 - effAlpha) + painted.b * effAlpha),
  };
}

/**
 * Light 3x3 box feather on a binary 0/255 mask to soften jagged segmentation edges.
 * Returns a Uint8Array of 0..255 alpha weights.
 */
export function featherMask(
  mask: Uint8Array,
  width: number,
  height: number
): Uint8Array {
  const out = new Uint8Array(mask.length);
  for (let y = 0; y < height; y++) {
    const y0 = y > 0 ? y - 1 : 0;
    const y1 = y < height - 1 ? y + 1 : height - 1;
    const rowOffset = y * width;
    for (let x = 0; x < width; x++) {
      const idx = rowOffset + x;
      const center = mask[idx];
      const x0 = x > 0 ? x - 1 : 0;
      const x1 = x < width - 1 ? x + 1 : width - 1;

      // Fast path: if center and cardinal neighbors are identical, skip full sum
      if (
        center === mask[y0 * width + x] &&
        center === mask[y1 * width + x] &&
        center === mask[rowOffset + x0] &&
        center === mask[rowOffset + x1]
      ) {
        out[idx] = center;
        continue;
      }

      let sum = 0;
      let count = 0;
      for (let ny = y0; ny <= y1; ny++) {
        const nRow = ny * width;
        for (let nx = x0; nx <= x1; nx++) {
          sum += mask[nRow + nx];
          count++;
        }
      }
      out[idx] = Math.round(sum / count);
    }
  }
  return out;
}

export interface CompositeLayerInput {
  mask: Uint8Array;
  hex: string | null;
  coverage: number; // 0..100
  finish: FinishMode;
  visible: boolean;
}

/**
 * Composite all visible painted part layers onto a copy of the source RGBA image.
 */
export function compositeRecoloredImage(
  sourceData: Uint8ClampedArray,
  width: number,
  height: number,
  layers: CompositeLayerInput[],
  feather = true
): Uint8ClampedArray {
  const output = new Uint8ClampedArray(sourceData);

  for (const layer of layers) {
    if (!layer.visible || !layer.hex || layer.coverage <= 0) continue;
    const target = hexToRgb(layer.hex);
    const covNorm = layer.coverage / 100;
    const weights = feather ? featherMask(layer.mask, width, height) : layer.mask;

    const pixelCount = width * height;
    for (let i = 0; i < pixelCount; i++) {
      const w = weights[i];
      if (w === 0) continue;
      const pIdx = i * 4;
      const pixelCov = covNorm * (w / 255);
      const rgb = recolorPixel({
        srcR: sourceData[pIdx],
        srcG: sourceData[pIdx + 1],
        srcB: sourceData[pIdx + 2],
        targetR: target.r,
        targetG: target.g,
        targetB: target.b,
        coverage: pixelCov,
        finish: layer.finish,
      });
      // Blend over current output in case masks overlap at feathered edges
      if (w === 255) {
        output[pIdx] = rgb.r;
        output[pIdx + 1] = rgb.g;
        output[pIdx + 2] = rgb.b;
      } else {
        const a = w / 255;
        output[pIdx] = clamp255(output[pIdx] * (1 - a) + rgb.r * a);
        output[pIdx + 1] = clamp255(output[pIdx + 1] * (1 - a) + rgb.g * a);
        output[pIdx + 2] = clamp255(output[pIdx + 2] * (1 - a) + rgb.b * a);
      }
    }
  }

  return output;
}
