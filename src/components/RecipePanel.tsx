import React, { useState } from 'react';
import { Copy, Check, FileJson, Download, FileText } from 'lucide-react';
import type { PartLayer } from '../types';
import {
  buildRecipeRows,
  formatRecipeJson,
  formatRecipeMarkdown,
  formatRecipeText,
} from '../lib/recipeExport';

interface RecipePanelProps {
  parts: PartLayer[];
  onExportPng: () => void;
}

export const RecipePanel: React.FC<RecipePanelProps> = ({
  parts,
  onExportPng,
}) => {
  const [copiedMode, setCopiedMode] = useState<'text' | 'md' | null>(null);
  const rows = buildRecipeRows(parts);

  const copyToClipboard = async (content: string, mode: 'text' | 'md') => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMode(mode);
      setTimeout(() => setCopiedMode(null), 1800);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = content;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedMode(mode);
      setTimeout(() => setCopiedMode(null), 1800);
    }
  };

  const downloadJson = () => {
    const json = formatRecipeJson(parts, 'Mini Paint Studio Recipe');
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mini-paint-recipe.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-[#2a2d36] p-3">
        <p className="text-xs text-zinc-400">
          Desk-ready shopping &amp; painting recipe for your active miniature
          parts.
        </p>
        <div className="mt-2.5 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={() =>
              copyToClipboard(formatRecipeText(parts), 'text')
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#323642] bg-[#22252e] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-[#2a2e39] disabled:opacity-40 cursor-pointer"
          >
            {copiedMode === 'text' ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-zinc-400" />
            )}
            {copiedMode === 'text' ? 'Copied!' : 'Copy Text'}
          </button>

          <button
            type="button"
            disabled={rows.length === 0}
            onClick={() =>
              copyToClipboard(formatRecipeMarkdown(parts), 'md')
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#323642] bg-[#22252e] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-[#2a2e39] disabled:opacity-40 cursor-pointer"
          >
            {copiedMode === 'md' ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <FileText className="h-3.5 w-3.5 text-zinc-400" />
            )}
            {copiedMode === 'md' ? 'Copied!' : 'Copy Markdown'}
          </button>

          <button
            type="button"
            disabled={rows.length === 0}
            onClick={downloadJson}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#323642] bg-[#22252e] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-[#2a2e39] disabled:opacity-40 cursor-pointer"
          >
            <FileJson className="h-3.5 w-3.5 text-zinc-400" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={onExportPng}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export PNG
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {rows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#323642] p-6 text-center text-xs text-zinc-400">
            Select a part on the left, mask it on the miniature, and pick a
            Citadel, Vallejo, or Army Painter bottle to build your recipe.
          </div>
        ) : (
          <div className="space-y-2">
            {rows.map((row, idx) => {
              const hex = row.paint?.hex ?? row.customHex ?? '#888888';
              return (
                <div
                  key={`${row.partName}-${idx}`}
                  className="flex items-start gap-2.5 rounded-lg border border-[#2a2d36] bg-[#1e2129] p-2.5"
                >
                  <div
                    className={`mt-0.5 h-8 w-8 shrink-0 rounded-md border border-white/15 ${
                      row.finish === 'metallic' ? 'metallic-swatch' : ''
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-100">
                        {row.partName}
                      </span>
                      <span className="font-mono text-[10px] text-zinc-400">
                        {hex}
                      </span>
                    </div>
                    {row.paint ? (
                      <>
                        <p className="truncate text-xs text-amber-300">
                          {row.paint.name}
                          {row.paint.code ? ` (${row.paint.code})` : ''}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          {row.paint.brand} · {row.paint.range} · {row.finish} (
                          {row.coverage}%)
                        </p>
                      </>
                    ) : (
                      <p className="text-[11px] text-zinc-400">
                        Custom swatch · {row.finish} ({row.coverage}%)
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
