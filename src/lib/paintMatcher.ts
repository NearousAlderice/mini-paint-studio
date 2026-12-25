import rawPaints from '../data/paints.json';
import {
  ALLOWED_BRANDS,
  type BrandName,
  type Paint,
  type PaintMatch,
} from '../types';
import { ciede2000, getMatchQualityLabel, hexToLab, type Lab } from './color';

interface IndexedPaint {
  paint: Paint;
  lab: Lab;
  searchKey: string;
}

const allowedBrandSet = new Set<string>(ALLOWED_BRANDS);

const indexedPaints: IndexedPaint[] = (rawPaints as Paint[])
  .filter((p) => allowedBrandSet.has(p.brand))
  .map((paint) => ({
    paint,
    lab: hexToLab(paint.hex),
    searchKey: `${paint.name} ${paint.brand} ${paint.range} ${paint.code ?? ''} ${paint.type}`.toLowerCase(),
  }));

const paintByIdMap = new Map<string, IndexedPaint>(
  indexedPaints.map((entry) => [entry.paint.id, entry])
);

export const ALL_PAINTS: readonly Paint[] = indexedPaints.map((e) => e.paint);

export function getPaintById(id: string | null | undefined): Paint | undefined {
  if (!id) return undefined;
  return paintByIdMap.get(id)?.paint;
}

export function getBrandCounts(): Record<BrandName, number> {
  const counts: Record<BrandName, number> = {
    Citadel: 0,
    Vallejo: 0,
    'The Army Painter': 0,
  };
  for (const { paint } of indexedPaints) {
    counts[paint.brand]++;
  }
  return counts;
}

export function getRangesForBrand(brand: BrandName | 'All'): string[] {
  const ranges = new Set<string>();
  for (const { paint } of indexedPaints) {
    if (brand === 'All' || paint.brand === brand) {
      ranges.add(paint.range);
    }
  }
  return Array.from(ranges).sort((a, b) => a.localeCompare(b));
}

export interface PaintFilterOptions {
  brand?: BrandName | 'All';
  range?: string | 'All';
  finish?: 'all' | 'matte' | 'metallic';
  type?: string | 'All';
  query?: string;
}

export function filterPaints(options: PaintFilterOptions = {}): Paint[] {
  const {
    brand = 'All',
    range = 'All',
    finish = 'all',
    type = 'All',
    query = '',
  } = options;
  const terms = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const results: Paint[] = [];
  for (const entry of indexedPaints) {
    const p = entry.paint;
    if (brand !== 'All' && p.brand !== brand) continue;
    if (range !== 'All' && p.range !== range) continue;
    if (finish === 'matte' && p.metallic) continue;
    if (finish === 'metallic' && !p.metallic) continue;
    if (type !== 'All' && p.type !== type) continue;
    if (terms.length > 0 && !terms.every((t) => entry.searchKey.includes(t))) {
      continue;
    }
    results.push(p);
  }
  return results;
}

export interface MatchOptions {
  brands?: BrandName[];
  excludePaintId?: string;
  matchMetallic?: boolean;
  limit?: number;
}

export function findClosestPaintsByHex(
  hex: string,
  options: MatchOptions = {}
): PaintMatch[] {
  const targetLab = hexToLab(hex);
  const { brands, excludePaintId, matchMetallic, limit = 6 } = options;
  const brandFilter = brands ? new Set<BrandName>(brands) : null;

  const scored: PaintMatch[] = [];
  for (const entry of indexedPaints) {
    const p = entry.paint;
    if (excludePaintId && p.id === excludePaintId) continue;
    if (brandFilter && !brandFilter.has(p.brand)) continue;
    if (matchMetallic !== undefined && p.metallic !== matchMetallic) continue;

    const deltaE = ciede2000(targetLab, entry.lab);
    scored.push({
      paint: p,
      deltaE,
      label: getMatchQualityLabel(deltaE),
    });
  }

  scored.sort((a, b) => a.deltaE - b.deltaE);
  return scored.slice(0, limit);
}

/**
 * Given a real paint, returns the closest equivalents in EACH of the other two
 * supported brands, ordered by CIEDE2000 ΔE00.
 */
export function findCrossBrandMatches(
  paint: Paint,
  perBrandLimit = 3
): Record<BrandName, PaintMatch[]> {
  const otherBrands = ALLOWED_BRANDS.filter((b) => b !== paint.brand);
  const result: Record<BrandName, PaintMatch[]> = {
    Citadel: [],
    Vallejo: [],
    'The Army Painter': [],
  };

  for (const other of otherBrands) {
    result[other] = findClosestPaintsByHex(paint.hex, {
      brands: [other],
      excludePaintId: paint.id,
      matchMetallic: paint.metallic,
      limit: perBrandLimit,
    });
  }

  return result;
}
