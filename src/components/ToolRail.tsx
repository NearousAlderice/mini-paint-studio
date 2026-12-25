import React from 'react';
import {
  MousePointerClick,
  Wand2,
  Paintbrush,
  Eraser,
  Undo2,
  Trash2,
} from 'lucide-react';
import type { ToolMode } from '../types';

interface ToolRailProps {
  tool: ToolMode;
  onSelectTool: (tool: ToolMode) => void;
  brushSize: number;
  onChangeBrushSize: (size: number) => void;
  wandTolerance: number;
  onChangeWandTolerance: (tol: number) => void;
  canUndo: boolean;
  onUndo: () => void;
  onClearActiveMask: () => void;
  activePartName: string;
}

const TOOLS: {
  id: ToolMode;
  label: string;
  hint: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'ai',
    label: 'AI Select',
    hint: 'Click-to-segment (SlimSAM)',
    icon: MousePointerClick,
  },
  {
    id: 'wand',
    label: 'Magic Wand',
    hint: 'Instant luminance flood-fill',
    icon: Wand2,
  },
  {
    id: 'brush',
    label: 'Brush',
    hint: 'Paint fine details (eyes, trim)',
    icon: Paintbrush,
  },
  {
    id: 'eraser',
    label: 'Eraser',
    hint: 'Trim mask edges',
    icon: Eraser,
  },
];

export const ToolRail: React.FC<ToolRailProps> = ({
  tool,
  onSelectTool,
  brushSize,
  onChangeBrushSize,
  wandTolerance,
  onChangeWandTolerance,
  canUndo,
  onUndo,
  onClearActiveMask,
  activePartName,
}) => {
  return (
    <section className="border-b border-[#2a2d36] p-3">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          Masking Tools
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title="Undo last mask edit"
            className="rounded p-1 text-zinc-400 transition hover:bg-[#2a2e39] hover:text-zinc-100 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClearActiveMask}
            title={`Clear mask for ${activePartName}`}
            className="rounded p-1 text-zinc-400 transition hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {TOOLS.map((t) => {
          const Icon = t.icon;
          const active = tool === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectTool(t.id)}
              title={t.hint}
              className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-left text-xs font-medium transition cursor-pointer ${
                active
                  ? 'border-amber-500/70 bg-amber-500/15 text-amber-200'
                  : 'border-[#2c303a] bg-[#20232b] text-zinc-300 hover:border-[#3c414f] hover:bg-[#262a34]'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-amber-400' : 'text-zinc-400'}`} />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tool-specific slider */}
      {tool === 'wand' && (
        <div className="mt-3 rounded-md bg-[#16181d] p-2.5">
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className="text-zinc-400">Wand Tolerance</span>
            <span className="font-mono text-zinc-200">{wandTolerance}</span>
          </div>
          <input
            type="range"
            min={5}
            max={85}
            value={wandTolerance}
            onChange={(e) => onChangeWandTolerance(Number(e.target.value))}
            className="w-full accent-amber-500"
          />
          <p className="mt-1 text-[10px] text-zinc-500">
            Click a shaded area to select it. Hold Shift + click to subtract.
          </p>
        </div>
      )}

      {(tool === 'brush' || tool === 'eraser') && (
        <div className="mt-3 rounded-md bg-[#16181d] p-2.5">
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className="text-zinc-400">
              {tool === 'brush' ? 'Brush Size' : 'Eraser Size'}
            </span>
            <span className="font-mono text-zinc-200">{brushSize}px</span>
          </div>
          <input
            type="range"
            min={2}
            max={60}
            value={brushSize}
            onChange={(e) => onChangeBrushSize(Number(e.target.value))}
            className="w-full accent-amber-500"
          />
          <p className="mt-1 text-[10px] text-zinc-500">
            Great for eyes, belt buckles, sword edges, and fine touch-ups.
          </p>
        </div>
      )}

      {tool === 'ai' && (
        <div className="mt-3 rounded-md bg-[#16181d] p-2.5 text-[11px] leading-relaxed text-zinc-400">
          <span className="font-medium text-emerald-400">Left-click</span> to add
          a part, <span className="font-medium text-rose-400">Right-click</span>{' '}
          to exclude bleed, then hit{' '}
          <span className="font-medium text-zinc-200">Apply to Part</span>.
        </div>
      )}
    </section>
  );
};
