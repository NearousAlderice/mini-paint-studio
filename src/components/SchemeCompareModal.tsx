import React, { useState } from 'react';
import { X, Save, Trash2, CheckCircle2, Layers } from 'lucide-react';
import type { SavedScheme } from '../types';
import { getPaintById } from '../lib/paintMatcher';

interface SchemeCompareModalProps {
  open: boolean;
  onClose: () => void;
  schemes: SavedScheme[];
  onSaveCurrent: (name: string) => void;
  onLoadScheme: (scheme: SavedScheme) => void;
  onDeleteScheme: (id: string) => void;
}

export const SchemeCompareModal: React.FC<SchemeCompareModalProps> = ({
  open,
  onClose,
  schemes,
  onSaveCurrent,
  onLoadScheme,
  onDeleteScheme,
}) => {
  const [name, setName] = useState('');

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const label = name.trim() || `Scheme ${schemes.length + 1}`;
    onSaveCurrent(label);
    setName('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[#303440] bg-[#1a1c22] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#2a2d36] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-zinc-100">
              Saved Paint Schemes — Side-by-Side Comparison
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-zinc-400 hover:bg-[#2a2e39] hover:text-zinc-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Save current scheme form */}
        <form
          onSubmit={handleSave}
          className="flex flex-wrap items-center gap-2 border-b border-[#2a2d36] bg-[#16181e] px-5 py-3"
        >
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name current scheme (e.g. Ultramarines Blue, Grimdark Crimson)…"
            className="min-w-[240px] flex-1 rounded-md border border-[#323642] bg-[#1f222b] px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-amber-500/60"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            Save Snapshot
          </button>
        </form>

        {/* Side-by-Side Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          {schemes.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#323642] py-12 text-center text-xs text-zinc-400">
              No saved schemes yet. Paint a few parts on your miniature and save
              a snapshot above to compare 2–4 color schemes side by side.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {schemes.map((scheme) => {
                const paintedParts = scheme.parts.filter(
                  (p) => p.paintId || p.customHex
                );
                return (
                  <div
                    key={scheme.id}
                    className="flex flex-col overflow-hidden rounded-lg border border-[#2d313d] bg-[#1f222a]"
                  >
                    <div className="relative aspect-[5/6] w-full overflow-hidden bg-[#131418]">
                      <img
                        src={scheme.thumbnailDataUrl}
                        alt={scheme.name}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-xs font-semibold text-zinc-100">
                            {scheme.name}
                          </h3>
                          <p className="text-[10px] text-zinc-500">
                            {new Date(scheme.createdAt).toLocaleDateString()} ·{' '}
                            {paintedParts.length} painted part
                            {paintedParts.length === 1 ? '' : 's'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteScheme(scheme.id)}
                          title="Delete scheme"
                          className="rounded p-1 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Swatch chips */}
                      <div className="mt-2.5 flex flex-wrap gap-1">
                        {paintedParts.map((sp) => {
                          const paint = getPaintById(sp.paintId);
                          const hex = paint?.hex ?? sp.customHex ?? '#888';
                          return (
                            <span
                              key={sp.partId}
                              title={`${sp.partName}: ${paint ? `${paint.brand} ${paint.name}` : hex}`}
                              className="inline-flex items-center gap-1 rounded bg-[#16181e] px-1.5 py-0.5 text-[10px] text-zinc-300"
                            >
                              <span
                                className="h-2.5 w-2.5 rounded-sm border border-white/15"
                                style={{ backgroundColor: hex }}
                              />
                              <span className="max-w-[90px] truncate">
                                {sp.partName}
                              </span>
                            </span>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onLoadScheme(scheme);
                          onClose();
                        }}
                        className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-md border border-amber-500/50 bg-amber-500/10 py-1.5 text-xs font-medium text-amber-300 transition hover:bg-amber-500/20 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Load Scheme
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
