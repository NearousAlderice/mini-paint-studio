import { describe, expect, it } from 'vitest';
import { getLuminance, rgbToHsl } from '../color';
import { compositeRecoloredImage, recolorPixel } from '../recolor';

describe('Luminance-preserving miniature recoloring', () => {
  it('preserves strict shadow < midtone < highlight luminance ordering on zenithal-primed gray', () => {
    const target = { r: 154, g: 24, b: 30 };
    const shadow = recolorPixel({
      srcR: 45,
      srcG: 45,
      srcB: 45,
      targetR: target.r,
      targetG: target.g,
      targetB: target.b,
      coverage: 0.85,
      finish: 'matte',
    });
    const midtone = recolorPixel({
      srcR: 128,
      srcG: 128,
      srcB: 128,
      targetR: target.r,
      targetG: target.g,
      targetB: target.b,
      coverage: 0.85,
      finish: 'matte',
    });
    const highlight = recolorPixel({
      srcR: 220,
      srcG: 220,
      srcB: 220,
      targetR: target.r,
      targetG: target.g,
      targetB: target.b,
      coverage: 0.85,
      finish: 'matte',
    });

    const lShadow = getLuminance(shadow.r, shadow.g, shadow.b);
    const lMid = getLuminance(midtone.r, midtone.g, midtone.b);
    const lHigh = getLuminance(highlight.r, highlight.g, highlight.b);

    expect(lShadow).toBeLessThan(lMid);
    expect(lMid).toBeLessThan(lHigh);
    expect(lShadow).toBeGreaterThan(0.02);
    expect(lHigh).toBeLessThan(0.98);
  });

  it('infuses target hue onto a neutral gray primed pixel', () => {
    const bluePaint = { r: 28, g: 88, b: 178 };
    const result = recolorPixel({
      srcR: 140,
      srcG: 140,
      srcB: 140,
      targetR: bluePaint.r,
      targetG: bluePaint.g,
      targetB: bluePaint.b,
      coverage: 0.85,
      finish: 'matte',
    });

    expect(result.b).toBeGreaterThan(result.r);
    expect(result.b).toBeGreaterThan(result.g);
    const resHsl = rgbToHsl(result);
    const targetHsl = rgbToHsl(bluePaint);
    expect(Math.abs(resHsl.h - targetHsl.h)).toBeLessThan(5);
  });

  it('boosts specular highlight contrast in metallic mode vs matte mode', () => {
    const gold = { r: 196, g: 155, b: 62 };
    const matteHigh = recolorPixel({
      srcR: 225,
      srcG: 225,
      srcB: 225,
      targetR: gold.r,
      targetG: gold.g,
      targetB: gold.b,
      coverage: 0.85,
      finish: 'matte',
    });
    const metalHigh = recolorPixel({
      srcR: 225,
      srcG: 225,
      srcB: 225,
      targetR: gold.r,
      targetG: gold.g,
      targetB: gold.b,
      coverage: 0.85,
      finish: 'metallic',
    });

    expect(getLuminance(metalHigh.r, metalHigh.g, metalHigh.b)).toBeGreaterThan(
      getLuminance(matteHigh.r, matteHigh.g, matteHigh.b)
    );
  });

  it('leaves unmasked pixels untouched in compositeRecoloredImage', () => {
    const src = new Uint8ClampedArray([
      128, 128, 128, 255,
      128, 128, 128, 255,
    ]);
    const mask = new Uint8Array([255, 0]);
    const out = compositeRecoloredImage(
      src,
      2,
      1,
      [{ mask, hex: '#C02020', coverage: 90, finish: 'matte', visible: true }],
      false
    );

    expect(out[0]).toBeGreaterThan(out[1]);
    expect(out[4]).toBe(128);
    expect(out[5]).toBe(128);
    expect(out[6]).toBe(128);
  });
});
