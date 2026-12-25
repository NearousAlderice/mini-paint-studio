import { describe, expect, it } from 'vitest';
import { ALLOWED_BRANDS } from '../../types';
import {
  ALL_PAINTS,
  filterPaints,
  findClosestPaintsByHex,
  findCrossBrandMatches,
  getBrandCounts,
} from '../paintMatcher';

describe('Real miniature paint matcher', () => {
  it('strictly contains ONLY Citadel, Vallejo, and The Army Painter', () => {
    const allowed = new Set<string>(ALLOWED_BRANDS);
    expect(ALL_PAINTS.length).toBeGreaterThan(2000);

    for (const paint of ALL_PAINTS) {
      expect(allowed.has(paint.brand)).toBe(true);
      expect(paint.hex).toMatch(/^#[0-9A-F]{6}$/);
    }

    const counts = getBrandCounts();
    expect(counts.Citadel).toBeGreaterThan(400);
    expect(counts.Vallejo).toBeGreaterThan(1000);
    expect(counts['The Army Painter']).toBeGreaterThan(600);
    expect(
      counts.Citadel + counts.Vallejo + counts['The Army Painter']
    ).toBe(ALL_PAINTS.length);
  });

  it('filters by brand, metallic finish, and text query', () => {
    const citadelMetallics = filterPaints({
      brand: 'Citadel',
      finish: 'metallic',
    });
    expect(citadelMetallics.length).toBeGreaterThan(10);
    expect(citadelMetallics.every((p) => p.brand === 'Citadel' && p.metallic)).toBe(
      true
    );

    const mephiston = filterPaints({ brand: 'Citadel', query: 'Mephiston' });
    expect(mephiston.length).toBeGreaterThan(0);
    expect(mephiston[0].name.toLowerCase()).toContain('mephiston');
  });

  it('returns cross-brand nearest matches in ONLY the other two brands ordered by ΔE00', () => {
    const [mephiston] = filterPaints({ brand: 'Citadel', query: 'Mephiston Red' });
    expect(mephiston).toBeDefined();

    const cross = findCrossBrandMatches(mephiston, 4);
    expect(cross.Citadel).toHaveLength(0);
    expect(cross.Vallejo).toHaveLength(4);
    expect(cross['The Army Painter']).toHaveLength(4);

    for (const brand of ['Vallejo', 'The Army Painter'] as const) {
      const list = cross[brand];
      for (let i = 0; i < list.length; i++) {
        expect(list[i].paint.brand).toBe(brand);
        if (i > 0) {
          expect(list[i].deltaE).toBeGreaterThanOrEqual(list[i - 1].deltaE);
        }
      }
    }
  });

  it('finds closest real paints for a custom hex color ordered by ΔE00', () => {
    const matches = findClosestPaintsByHex('#8B1E24', { limit: 5 });
    expect(matches).toHaveLength(5);
    for (let i = 1; i < matches.length; i++) {
      expect(matches[i].deltaE).toBeGreaterThanOrEqual(matches[i - 1].deltaE);
    }
  });
});
