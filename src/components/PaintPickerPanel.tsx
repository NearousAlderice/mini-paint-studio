import React, { useMemo, useState } from 'react';
import { Search, Sparkles, ArrowRightLeft, Palette, X } from 'lucide-react';
import {
  ALLOWED_BRANDS,
  type BrandName,
  type Paint,
  type PartLayer,
} from '../types';
import {
  filterPaints,
  findClosestPaintsByHex,
  findCrossBrandMatches,
  getBrandCounts,
  getPaintById,
  getRangesForBrand,
} from '../lib/paintMatcher';
import { isValidHex, normalizeHex } from '../lib/color';

interface PaintPickerPanelProps {
  activePart: PartLayer;
  onAssignPaint: (paint: Paint) => void;
  onAssignCustomHex: (hex: string) => void;
  onClearPaint: () => void;
}

const BRAND_COUNTS = getBrandCounts();
const TOTAL_COUNT =
  BRAND_COUNTS.Citadel +
  BRAND_COUNTS.Vallejo +
  BRAND_COUNTS['The Army Painter'];

const PAINT_TYPES = [
  'All',
  'opaque',
  'contrast',
  'wash',
  'glaze',
  'ink',
  'primer',
  'technical',
] as const;

function badgeClass(label: string): string {
  switch (label) {
    case 'Exact':
    case 'Very close':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'Close':
      return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    case 'Approximate':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    default:
      return 'bg-zinc-700/40 text-zinc-400 border-zinc-600/40';
  }
}

export const PaintPickerPanel: React.FC<PaintPickerPanelProps> = ({
  activePart,
  onAssignPaint,
  onAssignCustomHex,
  onClearPaint,
}) => {
  const [brand, setBrand] = useState<BrandName | 'All'>('All');
  const [range, setRange] = useState<string>('All');
  const [finish, setFinish] = useState<'all' | 'matte' | 'metallic'>('all');
  const [type, setType] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(80);
  const [showCustomMatcher, setShowCustomMatcher] = useState(false);
  const [customInput, setCustomInput] = useState(
    activePart.customHex ?? '#9A1F24'
  );

  const selectedPaint = useMemo(
    () => getPaintById(activePart.paintId),
    [activePart.paintId]
  );

  const ranges = useMemo(() => getRangesForBrand(brand), [brand]);

  const filtered = useMemo(() => {
    setVisibleLimit(80);
    return filterPaints({ brand, range, finish, type, query });
  }, [brand, range, finish, type, query]);

  const crossBrandMatches = useMemo(() => {
    if (!selectedPaint) return null;
    return findCrossBrandMatches(selectedPaint, 3);
  }, [selectedPaint]);

  const customHexMatches = useMemo(() => {
    if (!showCustomMatcher || !isValidHex(customInput)) return [];
    return findClosestPaintsByHex(normalizeHex(customInput), { limit: 6 });
  }, [showCustomMatcher, customInput]);

  const handleBrandChange = (nextBrand: BrandName | 'All') => {
    setBrand(nextBrand);
    setRange('All');
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Active Part Header */}
      <div className="flex items-center justify-between border-b border-[#2a2d36] bg-[#181a20] px-3 py-2">
        <div className="min-w-0">
          <span className="text-[10px] uppercase tracking-wider text-zinc-500">
            Painting Part
          </span>
          <p className="truncate text-xs font-semibold text-zinc-100">
            {activePart.name}
            {selectedPaint && (
              <span className="ml-1.5 font-normal text-amber-300">
                · {selectedPaint.name}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowCustomMatcher((v) => !v)}
            title="Match a custom hex color to real paints"
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
              showCustomMatcher
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                : 'border-[#323642] bg-[#22252e] text-zinc-300 hover:bg-[#2a2e39]'
            }`}
          >
            <Palette className="h-3 w-3" />
            Match Hex
          </button>
          {(activePart.paintId || activePart.customHex) && (
            <button
              type="button"
              onClick={onClearPaint}
              title="Remove paint from this part"
              className="rounded p-1 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Optional Custom Hex -> Real Paint Matcher */}
      {showCustomMatcher && (
        <div className="border-b border-[#2a2d36] bg-[#16181e] p-3">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={isValidHex(customInput) ? normalizeHex(customInput) : '#9A1F24'}
              onChange={(e) => setCustomInput(e.target.value.toUpperCase())}
              className="h-8 w-10 cursor-pointer rounded border border-[#323642] bg-transparent p-0.5"
            />
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="#9A1F24"
              className="w-24 rounded border border-[#323642] bg-[#1d2028] px-2 py-1 font-mono text-xs text-zinc-100 outline-none focus:border-amber-500/60"
            />
            <button
              type="button"
              disabled={!isValidHex(customInput)}
              onClick={() => onAssignCustomHex(normalizeHex(customInput))}
              className="ml-auto rounded bg-[#2a2e39] px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:bg-[#353a48] disabled:opacity-40 cursor-pointer"
            >
              Apply Custom
            </button>
          </div>
          {customHexMatches.length > 0 && (
            <div className="mt-2.5 space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Closest Real Bottles (CIEDE2000 ΔE00)
              </p>
              {customHexMatches.map((m) => (
                <button
                  key={m.paint.id}
                  type="button"
                  onClick={() => onAssignPaint(m.paint)}
                  className="flex w-full items-center gap-2 rounded border border-[#2a2d36] bg-[#1d2028] px-2 py-1 text-left transition hover:border-amber-500/50 cursor-pointer"
                >
                  <span
                    className={`h-4 w-4 shrink-0 rounded border border-white/15 ${
                      m.paint.metallic ? 'metallic-swatch' : ''
                    }`}
                    style={{ backgroundColor: m.paint.hex }}
                  />
                  <span className="min-w-0 flex-1 truncate text-[11px] text-zinc-200">
                    {m.paint.name}{' '}
                    <span className="text-zinc-500">
                      ({m.paint.brand})
                    </span>
                  </span>
                  <span className="font-mono text-[10px] text-zinc-400">
                    ΔE {m.deltaE.toFixed(1)}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[9px] font-medium ${badgeClass(
                      m.label
                    )}`}
                  >
                    {m.label}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Brand Tabs (STRICTLY 3 brands) */}
      <div className="border-b border-[#2a2d36] p-2.5 space-y-2">
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => handleBrandChange('All')}
            className={`rounded px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
              brand === 'All'
                ? 'bg-amber-500 text-zinc-950 font-semibold'
                : 'bg-[#21242d] text-zinc-300 hover:bg-[#2a2e39]'
            }`}
          >
            All ({TOTAL_COUNT.toLocaleString()})
          </button>
          {ALLOWED_BRANDS.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => handleBrandChange(b)}
              className={`truncate rounded px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
                brand === b
                  ? 'bg-amber-500 text-zinc-950 font-semibold'
                  : 'bg-[#21242d] text-zinc-300 hover:bg-[#2a2e39]'
              }`}
            >
              {b === 'The Army Painter' ? 'Army Painter' : b} (
              {BRAND_COUNTS[b].toLocaleString()})
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search paint name, range, or code…"
            className="w-full rounded-md border border-[#303440] bg-[#16181e] py-1.5 pl-8 pr-7 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-amber-500/60"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Range + Finish + Type Filters */}
        <div className="grid grid-cols-3 gap-1.5">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            aria-label="Filter by paint range"
            className="rounded border border-[#303440] bg-[#16181e] px-1.5 py-1 text-[11px] text-zinc-200 outline-none focus:border-amber-500/60"
          >
            <option value="All">All Ranges</option>
            {ranges.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select
            value={finish}
            onChange={(e) =>
              setFinish(e.target.value as 'all' | 'matte' | 'metallic')
            }
            aria-label="Filter by finish"
            className="rounded border border-[#303440] bg-[#16181e] px-1.5 py-1 text-[11px] text-zinc-200 outline-none focus:border-amber-500/60"
          >
            <option value="all">All Finishes</option>
            <option value="matte">Matte / Non-Metal</option>
            <option value="metallic">Metallic Only</option>
          </select>

          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            aria-label="Filter by paint type"
            className="rounded border border-[#303440] bg-[#16181e] px-1.5 py-1 text-[11px] text-zinc-200 outline-none focus:border-amber-500/60"
          >
            {PAINT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === 'All' ? 'All Types' : t[0].toUpperCase() + t.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Scrollable Paint Catalogue */}
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        <div className="mb-1.5 flex items-center justify-between px-1 text-[10px] text-zinc-500">
          <span>
            Showing {Math.min(visibleLimit, filtered.length)} of{' '}
            {filtered.length.toLocaleString()} paints
          </span>
        </div>

        <div className="space-y-1">
          {filtered.slice(0, visibleLimit).map((paint) => {
            const isSelected = activePart.paintId === paint.id;
            return (
              <button
                key={paint.id}
                type="button"
                onClick={() => onAssignPaint(paint)}
                className={`flex w-full items-center gap-2.5 rounded-md border px-2 py-1.5 text-left transition cursor-pointer ${
                  isSelected
                    ? 'border-amber-500/70 bg-amber-500/15'
                    : 'border-transparent bg-[#1f222a]/70 hover:border-[#343846] hover:bg-[#252933]'
                }`}
              >
                <span
                  className={`relative h-7 w-7 shrink-0 rounded border border-white/15 ${
                    paint.metallic ? 'metallic-swatch' : ''
                  }`}
                  style={{ backgroundColor: paint.hex }}
                >
                  {paint.metallic && (
                    <Sparkles className="absolute -right-1 -top-1 h-2.5 w-2.5 text-amber-300 drop-shadow" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="truncate text-xs font-medium text-zinc-100">
                      {paint.name}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                      {paint.hex}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-zinc-400">
                    <span className="truncate">
                      {paint.brand} · {paint.range}
                    </span>
                    {paint.code && (
                      <span className="shrink-0 rounded bg-[#16181e] px-1 font-mono text-[9px] text-zinc-400">
                        {paint.code}
                      </span>
                    )}
                    <span className="ml-auto shrink-0 capitalize text-zinc-500">
                      {paint.type}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {filtered.length > visibleLimit && (
          <button
            type="button"
            onClick={() => setVisibleLimit((n) => n + 100)}
            className="mt-2 w-full rounded-md border border-[#303440] bg-[#20232b] py-1.5 text-xs font-medium text-zinc-300 hover:bg-[#282c36] cursor-pointer"
          >
            Load more ({filtered.length - visibleLimit} remaining)
          </button>
        )}

        {filtered.length === 0 && (
          <div className="py-8 text-center text-xs text-zinc-500">
            No paints match your current filters.
          </div>
        )}
      </div>

      {/* Cross-Brand Closest Matches (ΔE00) */}
      {selectedPaint && crossBrandMatches && (
        <div className="max-h-[265px] overflow-y-auto border-t border-[#2a2d36] bg-[#171920] p-2.5">
          <div className="mb-2 flex items-center gap-1.5">
            <ArrowRightLeft className="h-3.5 w-3.5 text-amber-400" />
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
              Cross-Brand Equivalents (ΔE00)
            </h3>
          </div>

          <div className="space-y-2">
            {ALLOWED_BRANDS.filter((b) => b !== selectedPaint.brand).map(
              (otherBrand) => {
                const matches = crossBrandMatches[otherBrand];
                return (
                  <div key={otherBrand}>
                    <p className="mb-1 text-[10px] font-semibold text-zinc-400">
                      Closest in {otherBrand}
                    </p>
                    <div className="space-y-1">
                      {matches.map((m) => (
                        <button
                          key={m.paint.id}
                          type="button"
                          onClick={() => onAssignPaint(m.paint)}
                          title="Click to swap to this paint"
                          className="flex w-full items-center gap-2 rounded border border-[#2a2d36] bg-[#1e2129] px-2 py-1 text-left transition hover:border-amber-500/50 cursor-pointer"
                        >
                          <span
                            className={`h-4 w-4 shrink-0 rounded border border-white/15 ${
                              m.paint.metallic ? 'metallic-swatch' : ''
                            }`}
                            style={{ backgroundColor: m.paint.hex }}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[11px] font-medium text-zinc-200">
                              {m.paint.name}
                            </p>
                            <p className="truncate text-[9px] text-zinc-500">
                              {m.paint.range}
                              {m.paint.code ? ` · ${m.paint.code}` : ''}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[10px] text-zinc-400">
                            ΔE {m.deltaE.toFixed(1)}
                          </span>
                          <span
                            className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-medium ${badgeClass(
                              m.label
                            )}`}
                          >
                            {m.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </div>
      )}
    </div>
  );
};
