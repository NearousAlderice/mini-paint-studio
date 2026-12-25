import React, { useRef } from 'react';
import {
  Upload,
  Sparkles,
  Columns2,
  Download,
  Layers,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Image as ImageIcon,
} from 'lucide-react';
import type { SamStatus } from '../types';

interface TopBarProps {
  samStatus: SamStatus;
  onUploadFile: (file: File) => void;
  onLoadDemo: () => void;
  onEnableAi: () => void;
  showSplitCompare: boolean;
  onToggleSplitCompare: () => void;
  savedSchemeCount: number;
  onOpenSchemeCompare: () => void;
  onExportPng: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  samStatus,
  onUploadFile,
  onLoadDemo,
  onEnableAi,
  showSplitCompare,
  onToggleSplitCompare,
  savedSchemeCount,
  onOpenSchemeCompare,
  onExportPng,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
      e.target.value = '';
    }
  };

  return (
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2a2d36] bg-[#1a1c22] px-4 py-2.5">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 ring-1 ring-amber-500/40">
          <Sparkles className="h-4 w-4 text-amber-400" />
        </div>
        <div>
          <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
            Mini Paint Studio
          </h1>
          <p className="text-[11px] text-zinc-400">
            Citadel · Vallejo · The Army Painter — 100% in-browser
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400 cursor-pointer"
        >
          <Upload className="h-3.5 w-3.5" />
          Upload Photo
        </button>

        <button
          type="button"
          onClick={onLoadDemo}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#323642] bg-[#22252e] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-[#2a2e39] cursor-pointer"
        >
          <ImageIcon className="h-3.5 w-3.5 text-zinc-400" />
          Demo Mini
        </button>

        {/* AI Status Pill */}
        {samStatus.state === 'idle' ? (
          <button
            type="button"
            onClick={onEnableAi}
            title="Downloads SlimSAM (~45 MB) once and caches it locally in your browser"
            className="inline-flex items-center gap-1.5 rounded-md border border-sky-500/40 bg-sky-500/10 px-2.5 py-1.5 text-xs font-medium text-sky-300 transition hover:bg-sky-500/20 cursor-pointer"
          >
            <Cpu className="h-3.5 w-3.5" />
            Load AI Select
          </button>
        ) : samStatus.state === 'loading' ||
          samStatus.state === 'encoding' ||
          samStatus.state === 'decoding' ? (
          <div className="inline-flex items-center gap-2 rounded-md border border-sky-500/30 bg-sky-950/50 px-2.5 py-1.5 text-xs text-sky-200">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
            <span className="max-w-[200px] truncate">{samStatus.message}</span>
            {samStatus.state === 'loading' && (
              <div className="h-1.5 w-14 overflow-hidden rounded-full bg-sky-950">
                <div
                  className="h-full bg-sky-400 transition-all"
                  style={{ width: `${samStatus.progress}%` }}
                />
              </div>
            )}
          </div>
        ) : samStatus.state === 'ready' ? (
          <div className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            AI Ready ({samStatus.backend.toUpperCase()})
          </div>
        ) : (
          <button
            type="button"
            onClick={onEnableAi}
            title={samStatus.message}
            className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20 cursor-pointer"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Retry AI
          </button>
        )}

        <div className="mx-0.5 hidden h-5 w-px bg-[#2c303b] sm:block" />

        <button
          type="button"
          onClick={onToggleSplitCompare}
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
            showSplitCompare
              ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
              : 'border-[#323642] bg-[#22252e] text-zinc-200 hover:bg-[#2a2e39]'
          }`}
        >
          <Columns2 className="h-3.5 w-3.5" />
          Before / After
        </button>

        <button
          type="button"
          onClick={onOpenSchemeCompare}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#323642] bg-[#22252e] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-[#2a2e39] cursor-pointer"
        >
          <Layers className="h-3.5 w-3.5 text-zinc-400" />
          Schemes
          {savedSchemeCount > 0 && (
            <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
              {savedSchemeCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onExportPng}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#323642] bg-[#22252e] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-[#2a2e39] cursor-pointer"
        >
          <Download className="h-3.5 w-3.5 text-zinc-400" />
          Export PNG
        </button>
      </div>
    </header>
  );
};
