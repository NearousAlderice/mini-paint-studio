import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Pencil,
  Check,
  Sparkles,
  Droplets,
  Circle,
} from 'lucide-react';
import type { FinishMode, PartLayer } from '../types';
import { getPaintById } from '../lib/paintMatcher';

interface PartsPanelProps {
  parts: PartLayer[];
  activePartId: string;
  maskCounts: Record<string, number>;
  onSelectPart: (id: string) => void;
  onAddPart: () => void;
  onRenamePart: (id: string, name: string) => void;
  onDeletePart: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onUpdatePart: (id: string, patch: Partial<PartLayer>) => void;
}

const FINISH_MODES: {
  id: FinishMode;
  label: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'matte', label: 'Matte', desc: 'Flat acrylic', icon: Circle },
  { id: 'metallic', label: 'Metallic', desc: 'Specular sheen', icon: Sparkles },
  { id: 'wash', label: 'Wash', desc: 'Recess shade', icon: Droplets },
];

export const PartsPanel: React.FC<PartsPanelProps> = ({
  parts,
  activePartId,
  maskCounts,
  onSelectPart,
  onAddPart,
  onRenamePart,
  onDeletePart,
  onToggleVisibility,
  onUpdatePart,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');

  const activePart = parts.find((p) => p.id === activePartId) ?? parts[0];

  const startRename = (part: PartLayer) => {
    setEditingId(part.id);
    setDraftName(part.name);
  };

  const commitRename = () => {
    if (editingId && draftName.trim()) {
      onRenamePart(editingId, draftName.trim());
    }
    setEditingId(null);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-[#2a2d36] px-3 py-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          Model Parts ({parts.length})
        </h2>
        <button
          type="button"
          onClick={onAddPart}
          className="inline-flex items-center gap-1 rounded bg-[#252832] px-2 py-1 text-[11px] font-medium text-zinc-200 transition hover:bg-[#303442] cursor-pointer"
        >
          <Plus className="h-3 w-3" />
          Add Part
        </button>
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto p-2">
        {parts.map((part) => {
          const isActive = part.id === activePartId;
          const paint = getPaintById(part.paintId);
          const hex = paint?.hex ?? part.customHex ?? null;
          const pixels = maskCounts[part.id] ?? 0;

          return (
            <div
              key={part.id}
              onClick={() => onSelectPart(part.id)}
              className={`group flex items-center gap-2 rounded-md border px-2 py-2 transition cursor-pointer ${
                isActive
                  ? 'border-amber-500/60 bg-amber-500/10'
                  : 'border-transparent bg-[#1f222a]/70 hover:border-[#323643] hover:bg-[#242832]'
              }`}
            >
              {/* Swatch */}
              <div
                className={`h-6 w-6 shrink-0 rounded border border-white/15 ${
                  part.finish === 'metallic' ? 'metallic-swatch' : ''
                }`}
                style={{
                  backgroundColor: hex ?? 'transparent',
                  backgroundImage: hex
                    ? undefined
                    : 'repeating-conic-gradient(#343844 0% 25%, #22252d 0% 50%)',
                  backgroundSize: hex ? undefined : '8px 8px',
                }}
                title={paint ? `${paint.brand} ${paint.name}` : 'Unpainted'}
              />

              {/* Name + Paint subtitle */}
              <div className="min-w-0 flex-1">
                {editingId === part.id ? (
                  <div
                    className="flex items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      autoFocus
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename();
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      className="w-full rounded border border-amber-500/60 bg-[#14161b] px-1.5 py-0.5 text-xs text-zinc-100 outline-none"
                    />
                    <button
                      type="button"
                      onClick={commitRename}
                      className="rounded p-0.5 text-emerald-400 hover:bg-emerald-500/15"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-medium text-zinc-100">
                        {part.name}
                      </span>
                      {pixels > 0 && (
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: part.guideColor }}
                          title={`${pixels.toLocaleString()} pixels masked`}
                        />
                      )}
                    </div>
                    <p className="truncate text-[10px] text-zinc-400">
                      {paint
                        ? `${paint.brand} · ${paint.name}`
                        : part.customHex
                        ? `Custom ${part.customHex}`
                        : pixels > 0
                        ? 'Masked — pick a paint'
                        : 'No mask yet'}
                    </p>
                  </>
                )}
              </div>

              {/* Row actions */}
              <div
                className="flex items-center gap-0.5"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => startRename(part)}
                  title="Rename part"
                  className="rounded p-1 text-zinc-500 opacity-0 transition hover:bg-[#303442] hover:text-zinc-200 group-hover:opacity-100 cursor-pointer"
                >
                  <Pencil className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleVisibility(part.id)}
                  title={part.visible ? 'Hide layer' : 'Show layer'}
                  className="rounded p-1 text-zinc-400 transition hover:bg-[#303442] hover:text-zinc-100 cursor-pointer"
                >
                  {part.visible ? (
                    <Eye className="h-3.5 w-3.5" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5 text-zinc-600" />
                  )}
                </button>
                {parts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeletePart(part.id)}
                    title="Delete part"
                    className="rounded p-1 text-zinc-500 opacity-0 transition hover:bg-rose-500/15 hover:text-rose-300 group-hover:opacity-100 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Part Finish & Coverage Controls */}
      {activePart && (
        <div className="border-t border-[#2a2d36] bg-[#181a20] p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              {activePart.name} Finish
            </span>
            <span className="text-[10px] text-zinc-500">
              {(maskCounts[activePart.id] ?? 0) > 0
                ? `${maskCounts[activePart.id].toLocaleString()} px`
                : 'Unmasked'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1">
            {FINISH_MODES.map((m) => {
              const Icon = m.icon;
              const selected = activePart.finish === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdatePart(activePart.id, { finish: m.id })}
                  title={m.desc}
                  className={`flex flex-col items-center gap-0.5 rounded border py-1.5 text-[11px] font-medium transition cursor-pointer ${
                    selected
                      ? 'border-amber-500/70 bg-amber-500/15 text-amber-200'
                      : 'border-[#2c303a] bg-[#20232b] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {m.label}
                </button>
              );
            })}
          </div>

          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="text-zinc-400">Coverage / Opacity</span>
              <span className="font-mono text-zinc-200">
                {activePart.coverage}%
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              value={activePart.coverage}
              onChange={(e) =>
                onUpdatePart(activePart.id, {
                  coverage: Number(e.target.value),
                })
              }
              className="w-full accent-amber-500"
            />
            <div className="mt-0.5 flex justify-between text-[10px] text-zinc-500">
              <span>Contrast / Glaze</span>
              <span>Opaque Base</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
