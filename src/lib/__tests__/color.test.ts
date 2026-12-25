import { describe, expect, it } from 'vitest';
import {
  ciede2000,
  deltaEHex,
  getMatchQualityLabel,
  hexToLab,
  hexToRgb,
  rgbToHex,
} from '../color';

describe('CIEDE2000 color math', () => {
  it('returns 0 for identical Lab colors and identical hexes', () => {
    const lab = { L: 50, a: 2.6772, b: -79.7751 };
    expect(ciede2000(lab, lab)).toBe(0);
    expect(deltaEHex('#9A1115', '#9A1115')).toBe(0);
  });

  it('is symmetric for any color pair', () => {
    const a = hexToLab('#9A1115');
    const b = hexToLab('#2C5E9E');
    expect(ciede2000(a, b)).toBeCloseTo(ciede2000(b, a), 10);
  });

  // Official test pairs from Sharma, Wu & Dalal (2005), Table 1
  it('matches Sharma, Wu & Dalal (2005) reference test vectors', () => {
    // Pair 1: expected 2.0425
    expect(
      ciede2000(
        { L: 50.0, a: 2.6772, b: -79.7751 },
        { L: 50.0, a: 0.0, b: -82.7485 }
      )
    ).toBeCloseTo(2.0425, 4);

    // Pair 2: expected 2.8615
    expect(
      ciede2000(
        { L: 50.0, a: 3.1571, b: -77.2803 },
        { L: 50.0, a: 0.0, b: -82.7485 }
      )
    ).toBeCloseTo(2.8615, 4);

    // Pair 17: expected 4.3065
    expect(
      ciede2000(
        { L: 50.0, a: 2.5, b: 0.0 },
        { L: 50.0, a: 0.0, b: -2.5 }
      )
    ).toBeCloseTo(4.3065, 3);

    // Pair 23 (near-black): expected 0.9082
    expect(
      ciede2000(
        { L: 2.0776, a: 0.0795, b: -1.135 },
        { L: 0.9033, a: -0.0636, b: -0.5514 }
      )
    ).toBeCloseTo(0.9082, 4);
  });

  it('assigns clear plain-language match quality labels', () => {
    expect(getMatchQualityLabel(0.4)).toBe('Exact');
    expect(getMatchQualityLabel(1.8)).toBe('Very close');
    expect(getMatchQualityLabel(3.9)).toBe('Close');
    expect(getMatchQualityLabel(7.5)).toBe('Approximate');
    expect(getMatchQualityLabel(15.0)).toBe('Distant');
  });

  it('round-trips hex <-> rgb cleanly', () => {
    expect(rgbToHex(hexToRgb('#1a2b3c'))).toBe('#1A2B3C');
    expect(rgbToHex(hexToRgb('#abc'))).toBe('#AABBCC');
  });
});
