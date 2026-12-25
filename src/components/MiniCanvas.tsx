import React, { useEffect, useRef, useState } from 'react';
import { Check, Replace, RotateCcw, X } from 'lucide-react';
import type { SamPoint, SamStatus, ToolMode } from '../types';

interface MiniCanvasProps {
  width: number;
  height: number;
  sourceData: Uint8ClampedArray | null;
  compositeData: Uint8ClampedArray | null;
  activePartMask: Uint8Array | null;
  activePartPainted: boolean;
  activePartGuideColor: string;
  activePartName: string;
  tool: ToolMode;
  brushSize: number;
  showSplitCompare: boolean;
  samStatus: SamStatus;
  samPoints: SamPoint[];
  samPreviewMask: Uint8Array | null;
  onAddSamPoint: (pt: SamPoint) => void;
  onUndoSamPoint: () => void;
  onClearSamPoints: () => void;
  onApplySamMask: (mode: 'add' | 'replace') => void;
  onWandClick: (x: number, y: number, subtract: boolean) => void;
  onBrushStart: () => void;
  onBrushMove: (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    erase: boolean
  ) => void;
  onBrushEnd: () => void;
  canvasRefOut: React.RefObject<HTMLCanvasElement | null>;
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const c = hex.replace('#', '');
  return [
    parseInt(c.slice(0, 2), 16) || 245,
    parseInt(c.slice(2, 4), 16) || 158,
    parseInt(c.slice(4, 6), 16) || 11,
  ];
}

export const MiniCanvas: React.FC<MiniCanvasProps> = ({
  width,
  height,
  sourceData,
  compositeData,
  activePartMask,
  activePartPainted,
  activePartGuideColor,
  activePartName,
  tool,
  brushSize,
  showSplitCompare,
  samStatus,
  samPoints,
  samPreviewMask,
  onAddSamPoint,
  onUndoSamPoint,
  onClearSamPoints,
  onApplySamMask,
  onWandClick,
  onBrushStart,
  onBrushMove,
  onBrushEnd,
  canvasRefOut,
}) => {
  const [splitRatio, setSplitRatio] = useState(0.5);
  const [draggingSplit, setDraggingSplit] = useState(false);
  const isDrawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Render composite + before/after split + active mask guide + SAM preview
  useEffect(() => {
    const canvas = canvasRefOut.current;
    if (!canvas || !sourceData || !compositeData || width === 0 || height === 0) {
      return;
    }

    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const frame = new Uint8ClampedArray(compositeData);
    const splitX = showSplitCompare ? Math.round(width * splitRatio) : 0;

    // If Before/After split is enabled, left side shows original primed photo
    if (showSplitCompare && splitX > 0) {
      for (let y = 0; y < height; y++) {
        const row = y * width * 4;
        for (let x = 0; x < splitX; x++) {
          const i = row + x * 4;
          frame[i] = sourceData[i];
          frame[i + 1] = sourceData[i + 1];
          frame[i + 2] = sourceData[i + 2];
          frame[i + 3] = sourceData[i + 3];
        }
      }
    }

    // If active part has a mask but NO paint selected yet, tint it lightly so user sees selection
    if (activePartMask && !activePartPainted) {
      const [gr, gg, gb] = hexToRgbTuple(activePartGuideColor);
      const len = width * height;
      for (let i = 0; i < len; i++) {
        if (activePartMask[i] > 127) {
          const p = i * 4;
          frame[p] = Math.round(frame[p] * 0.62 + gr * 0.38);
          frame[p + 1] = Math.round(frame[p + 1] * 0.62 + gg * 0.38);
          frame[p + 2] = Math.round(frame[p + 2] * 0.62 + gb * 0.38);
        }
      }
    }

    // Live AI SAM preview mask overlay (bright cyan tint)
    if (samPreviewMask && samPreviewMask.length === width * height) {
      const len = width * height;
      for (let i = 0; i < len; i++) {
        if (samPreviewMask[i] > 127) {
          const p = i * 4;
          frame[p] = Math.round(frame[p] * 0.55 + 56 * 0.45);
          frame[p + 1] = Math.round(frame[p + 1] * 0.55 + 189 * 0.45);
          frame[p + 2] = Math.round(frame[p + 2] * 0.55 + 248 * 0.45);
        }
      }
    }

    ctx.putImageData(new ImageData(frame, width, height), 0, 0);

    // Draw Before/After divider line
    if (showSplitCompare) {
      ctx.save();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = Math.max(2, Math.round(width / 320));
      ctx.beginPath();
      ctx.moveTo(splitX, 0);
      ctx.lineTo(splitX, height);
      ctx.stroke();

      // Labels
      const fontSize = Math.max(12, Math.round(width / 48));
      ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = 'rgba(15, 17, 21, 0.78)';
      ctx.fillRect(10, 10, fontSize * 5.2, fontSize + 10);
      ctx.fillRect(width - fontSize * 5.4 - 10, 10, fontSize * 5.4, fontSize + 10);
      ctx.fillStyle = '#e5e7eb';
      ctx.fillText('PRIMED', 18, 14 + fontSize * 0.85);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('PAINTED', width - fontSize * 5.4 - 2, 14 + fontSize * 0.85);
      ctx.restore();
    }

    // Draw SAM positive (+) and negative (-) points
    if (samPoints.length > 0) {
      const r = Math.max(6, Math.round(width / 95));
      for (const pt of samPoints) {
        const px = pt.x * width;
        const py = pt.y * height;
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fillStyle = pt.label === 1 ? '#10b981' : '#f43f5e';
        ctx.fill();
        ctx.lineWidth = Math.max(2, r * 0.3);
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.restore();
      }
    }
  }, [
    width,
    height,
    sourceData,
    compositeData,
    activePartMask,
    activePartPainted,
    activePartGuideColor,
    showSplitCompare,
    splitRatio,
    samPoints,
    samPreviewMask,
    canvasRefOut,
  ]);

  const getCanvasCoords = (
    e: React.PointerEvent<HTMLCanvasElement>
  ): { x: number; y: number } | null => {
    const canvas = canvasRefOut.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const x = ((e.clientX - rect.left) / rect.width) * width;
    const y = ((e.clientY - rect.top) / rect.height) * height;
    return {
      x: Math.max(0, Math.min(width - 1, x)),
      y: Math.max(0, Math.min(height - 1, y)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasCoords(e);
    if (!pt) return;

    // Allow dragging split divider if near it
    if (showSplitCompare) {
      const splitPx = splitRatio * width;
      if (Math.abs(pt.x - splitPx) < Math.max(16, width * 0.025)) {
        setDraggingSplit(true);
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        return;
      }
    }

    if (tool === 'ai') {
      // Left-click (button 0) = positive (1), Right-click (button 2) = negative (0)
      const label: 0 | 1 = e.button === 2 ? 0 : 1;
      onAddSamPoint({
        x: pt.x / width,
        y: pt.y / height,
        label,
      });
      return;
    }

    if (tool === 'wand') {
      onWandClick(pt.x, pt.y, e.shiftKey || e.button === 2);
      return;
    }

    if (tool === 'brush' || tool === 'eraser') {
      isDrawingRef.current = true;
      lastPtRef.current = pt;
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      onBrushStart();
      const erase = tool === 'eraser' || e.button === 2;
      onBrushMove(pt.x, pt.y, pt.x, pt.y, erase);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasCoords(e);
    if (!pt) return;

    if (draggingSplit) {
      setSplitRatio(Math.max(0.05, Math.min(0.95, pt.x / width)));
      return;
    }

    if (!isDrawingRef.current || !lastPtRef.current) return;
    const erase = tool === 'eraser' || (e.buttons & 2) !== 0;
    onBrushMove(lastPtRef.current.x, lastPtRef.current.y, pt.x, pt.y, erase);
    lastPtRef.current = pt;
  };

  const handlePointerUp = () => {
    if (draggingSplit) {
      setDraggingSplit(false);
      return;
    }
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      lastPtRef.current = null;
      onBrushEnd();
    }
  };

  const cursorClass =
    tool === 'ai' || tool === 'wand'
      ? 'cursor-crosshair'
      : 'cursor-cell';

  return (
    <div
      ref={containerRef}
      className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden bg-[#131418] p-3"
    >
      {/* Floating AI Apply Bar when points are placed */}
      {tool === 'ai' && samPoints.length > 0 && (
        <div className="absolute top-4 z-20 flex flex-wrap items-center gap-2 rounded-lg border border-sky-500/40 bg-[#181b23]/95 px-3 py-2 shadow-xl backdrop-blur">
          <span className="text-xs font-medium text-sky-200">
            AI Selection ({samPoints.length} pt{samPoints.length > 1 ? 's' : ''})
          </span>
          <button
            type="button"
            disabled={!samPreviewMask}
            onClick={() => onApplySamMask('add')}
            className="inline-flex items-center gap-1 rounded bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-40 cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" />
            Apply to {activePartName}
          </button>
          <button
            type="button"
            disabled={!samPreviewMask}
            onClick={() => onApplySamMask('replace')}
            title="Replace existing mask on this part instead of adding"
            className="inline-flex items-center gap-1 rounded border border-[#343947] bg-[#232732] px-2 py-1 text-xs font-medium text-zinc-200 hover:bg-[#2c3140] disabled:opacity-40 cursor-pointer"
          >
            <Replace className="h-3.5 w-3.5" />
            Replace
          </button>
          <button
            type="button"
            onClick={onUndoSamPoint}
            title="Remove last point"
            className="rounded p-1 text-zinc-400 hover:bg-[#2a2e39] hover:text-zinc-100 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClearSamPoints}
            title="Clear AI points"
            className="rounded p-1 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Miniature Canvas */}
      <div className="relative flex max-h-full max-w-full items-center justify-center">
        <canvas
          ref={canvasRefOut}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`max-h-[calc(100vh-145px)] max-w-full rounded-lg border border-[#2a2d36] shadow-2xl touch-none ${cursorClass}`}
        />
      </div>

      {/* Bottom Status Hint Bar */}
      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-3 text-[11px] text-zinc-400">
        <span>
          Active part:{' '}
          <strong className="text-zinc-200">{activePartName}</strong>
        </span>
        <span className="text-zinc-600">•</span>
        {tool === 'ai' ? (
          <span>
            {samStatus.state === 'ready'
              ? 'Left-click: include part · Right-click: exclude · Apply to Part when happy'
              : samStatus.message || 'Click anywhere or press Load AI Select to start SlimSAM'}
          </span>
        ) : tool === 'wand' ? (
          <span>
            Click a shaded surface to flood-select · Shift+click or Right-click to subtract
          </span>
        ) : (
          <span>
            Drag to {tool === 'brush' ? 'paint' : 'erase'} mask ({brushSize}px) · Right-drag to erase
          </span>
        )}
        {showSplitCompare && (
          <>
            <span className="text-zinc-600">•</span>
            <span className="text-amber-300">
              Drag the amber vertical line to compare Primed vs. Painted
            </span>
          </>
        )}
      </div>
    </div>
  );
};
