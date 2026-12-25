import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Palette, ClipboardList } from 'lucide-react';
import type {
  Paint,
  PartLayer,
  SamPoint,
  SamStatus,
  SavedScheme,
  ToolMode,
} from './types';
import { createDemoMiniCanvas } from './lib/demoMini';
import { compositeRecoloredImage } from './lib/recolor';
import {
  applyBrushStroke,
  countMaskPixels,
  magicWandFill,
  mergeMask,
} from './lib/floodFill';
import { getPaintById } from './lib/paintMatcher';
import { SamWorkerClient } from './lib/samClient';
import { loadSavedSchemes, persistSavedSchemes } from './lib/storage';
import { TopBar } from './components/TopBar';
import { ToolRail } from './components/ToolRail';
import { PartsPanel } from './components/PartsPanel';
import { MiniCanvas } from './components/MiniCanvas';
import { PaintPickerPanel } from './components/PaintPickerPanel';
import { RecipePanel } from './components/RecipePanel';
import { SchemeCompareModal } from './components/SchemeCompareModal';

const GUIDE_COLORS = [
  '#38bdf8',
  '#f59e0b',
  '#34d399',
  '#f472b6',
  '#a78bfa',
  '#fb7185',
  '#2dd4bf',
];

function createDefaultParts(): PartLayer[] {
  return [
    {
      id: 'armor',
      name: 'Armor',
      paintId: null,
      coverage: 82,
      finish: 'matte',
      visible: true,
      guideColor: GUIDE_COLORS[0],
    },
    {
      id: 'cloak',
      name: 'Cloak',
      paintId: null,
      coverage: 78,
      finish: 'matte',
      visible: true,
      guideColor: GUIDE_COLORS[1],
    },
    {
      id: 'skin',
      name: 'Skin',
      paintId: null,
      coverage: 76,
      finish: 'matte',
      visible: true,
      guideColor: GUIDE_COLORS[2],
    },
    {
      id: 'weapon',
      name: 'Weapon',
      paintId: null,
      coverage: 85,
      finish: 'metallic',
      visible: true,
      guideColor: GUIDE_COLORS[3],
    },
    {
      id: 'trim',
      name: 'Trim',
      paintId: null,
      coverage: 85,
      finish: 'metallic',
      visible: true,
      guideColor: GUIDE_COLORS[4],
    },
    {
      id: 'base',
      name: 'Base',
      paintId: null,
      coverage: 80,
      finish: 'matte',
      visible: true,
      guideColor: GUIDE_COLORS[5],
    },
  ];
}

const MAX_IMAGE_DIM = 1100;

interface UndoEntry {
  partId: string;
  prevMask: Uint8Array;
}

export default function App() {
  const [imgSize, setImgSize] = useState({ width: 0, height: 0 });
  const [imageSignature, setImageSignature] = useState('demo-knight');
  const [sourceData, setSourceData] = useState<Uint8ClampedArray | null>(null);
  const [sourceDataUrl, setSourceDataUrl] = useState<string | null>(null);

  const [parts, setParts] = useState<PartLayer[]>(createDefaultParts);
  const [activePartId, setActivePartId] = useState<string>('armor');

  // Masks stored in a ref + revision counter so brush painting is silky smooth
  const masksRef = useRef<Record<string, Uint8Array>>({});
  const [maskVersion, setMaskVersion] = useState(0);
  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);

  const [tool, setTool] = useState<ToolMode>('wand');
  const [brushSize, setBrushSize] = useState(14);
  const [wandTolerance, setWandTolerance] = useState(28);
  const [showSplitCompare, setShowSplitCompare] = useState(false);

  // Right sidebar tab
  const [rightTab, setRightTab] = useState<'paints' | 'recipe'>('paints');

  // AI SAM state
  const [samStatus, setSamStatus] = useState<SamStatus>({
    state: 'idle',
    backend: 'idle',
    progress: 0,
    message: 'Click "Load AI Select" to enable SlimSAM in-browser segmentation.',
  });
  const [samPoints, setSamPoints] = useState<SamPoint[]>([]);
  const [samPreviewMask, setSamPreviewMask] = useState<Uint8Array | null>(null);
  const samClientRef = useRef<SamWorkerClient | null>(null);
  const samEncodedForRef = useRef<string | null>(null);

  // Saved schemes
  const [savedSchemes, setSavedSchemes] = useState<SavedScheme[]>(() =>
    loadSavedSchemes()
  );
  const [showSchemeModal, setShowSchemeModal] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activePart = useMemo(
    () => parts.find((p) => p.id === activePartId) ?? parts[0],
    [parts, activePartId]
  );

  // Ensure SamWorkerClient lifecycle
  useEffect(() => {
    const client = new SamWorkerClient(
      (status) => setSamStatus(status),
      (result) => setSamPreviewMask(result.mask)
    );
    samClientRef.current = client;
    return () => {
      client.dispose();
      samClientRef.current = null;
    };
  }, []);

  const loadFromCanvas = useCallback((srcCanvas: HTMLCanvasElement, sig: string) => {
    const ctx = srcCanvas.getContext('2d');
    if (!ctx) return;
    const { width, height } = srcCanvas;
    const imgData = ctx.getImageData(0, 0, width, height);
    masksRef.current = {};
    setUndoStack([]);
    setSamPoints([]);
    setSamPreviewMask(null);
    samEncodedForRef.current = null;
    setImgSize({ width, height });
    setImageSignature(sig);
    setSourceData(new Uint8ClampedArray(imgData.data));
    setSourceDataUrl(srcCanvas.toDataURL('image/png'));
    setMaskVersion((v) => v + 1);
  }, []);

  // Load built-in demo mini on initial mount
  const handleLoadDemo = useCallback(() => {
    const demo = createDemoMiniCanvas();
    loadFromCanvas(demo, 'demo-knight-v1');
  }, [loadFromCanvas]);

  useEffect(() => {
    handleLoadDemo();
  }, [handleLoadDemo]);

  // Handle user photo upload (PNG/JPG/WebP) with downscaling to MAX_IMAGE_DIM for fast AI + canvas ops
  const handleUploadFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(
            1,
            MAX_IMAGE_DIM / Math.max(img.naturalWidth, img.naturalHeight)
          );
          const w = Math.max(1, Math.round(img.naturalWidth * scale));
          const h = Math.max(1, Math.round(img.naturalHeight * scale));
          const off = document.createElement('canvas');
          off.width = w;
          off.height = h;
          const ctx = off.getContext('2d');
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, w, h);
          loadFromCanvas(off, `${file.name}-${w}x${h}`);
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    },
    [loadFromCanvas]
  );

  // Trigger SlimSAM encoding when user enables AI or switches to AI tool
  const triggerAiEncode = useCallback(() => {
    if (!sourceDataUrl || imgSize.width === 0) return;
    if (
      samEncodedForRef.current === imageSignature &&
      (samStatus.state === 'ready' || samStatus.state === 'encoding')
    ) {
      return;
    }
    samEncodedForRef.current = imageSignature;
    samClientRef.current?.encodeImage(sourceDataUrl, imgSize.width, imgSize.height);
  }, [sourceDataUrl, imgSize, imageSignature, samStatus.state]);

  const handleEnableAi = useCallback(() => {
    setTool('ai');
    triggerAiEncode();
  }, [triggerAiEncode]);

  const handleSelectTool = useCallback(
    (next: ToolMode) => {
      setTool(next);
      if (next === 'ai') {
        triggerAiEncode();
      }
    },
    [triggerAiEncode]
  );

  // Re-encode automatically if image changes while AI is already loaded
  useEffect(() => {
    if (
      tool === 'ai' &&
      sourceDataUrl &&
      samEncodedForRef.current !== imageSignature &&
      samStatus.state === 'ready'
    ) {
      triggerAiEncode();
    }
  }, [tool, sourceDataUrl, imageSignature, samStatus.state, triggerAiEncode]);

  // Decode SAM points whenever they change
  useEffect(() => {
    if (samStatus.state !== 'ready' && samStatus.state !== 'decoding') return;
    if (samPoints.length === 0) {
      setSamPreviewMask(null);
      return;
    }
    samClientRef.current?.decodePoints(samPoints, imgSize.width, imgSize.height);
  }, [samPoints, imgSize.width, imgSize.height, samStatus.state]);

  // Helper to get or create mask for a part
  const getOrCreateMask = useCallback(
    (partId: string): Uint8Array => {
      const len = imgSize.width * imgSize.height;
      let existing = masksRef.current[partId];
      if (!existing || existing.length !== len) {
        existing = new Uint8Array(len);
        masksRef.current[partId] = existing;
      }
      return existing;
    },
    [imgSize.width, imgSize.height]
  );

  const pushUndo = useCallback(
    (partId: string) => {
      const cur = getOrCreateMask(partId);
      setUndoStack((prev) => [
        ...prev.slice(-19),
        { partId, prevMask: new Uint8Array(cur) },
      ]);
    },
    [getOrCreateMask]
  );

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      masksRef.current[last.partId] = last.prevMask;
      setMaskVersion((v) => v + 1);
      return prev.slice(0, -1);
    });
  }, []);

  const handleClearActiveMask = useCallback(() => {
    pushUndo(activePartId);
    masksRef.current[activePartId] = new Uint8Array(imgSize.width * imgSize.height);
    setMaskVersion((v) => v + 1);
  }, [activePartId, imgSize.width, imgSize.height, pushUndo]);

  const handleApplySamMask = useCallback(
    (mode: 'add' | 'replace') => {
      if (!samPreviewMask) return;
      pushUndo(activePartId);
      const existing = getOrCreateMask(activePartId);
      masksRef.current[activePartId] = mergeMask(existing, samPreviewMask, mode);
      setSamPoints([]);
      setSamPreviewMask(null);
      setMaskVersion((v) => v + 1);
    },
    [samPreviewMask, activePartId, getOrCreateMask, pushUndo]
  );

  const handleWandClick = useCallback(
    (x: number, y: number, subtract: boolean) => {
      if (!sourceData) return;
      pushUndo(activePartId);
      const filled = magicWandFill(
        sourceData,
        imgSize.width,
        imgSize.height,
        x,
        y,
        wandTolerance
      );
      const existing = getOrCreateMask(activePartId);
      masksRef.current[activePartId] = mergeMask(
        existing,
        filled,
        subtract ? 'subtract' : 'add'
      );
      setMaskVersion((v) => v + 1);
    },
    [sourceData, imgSize.width, imgSize.height, wandTolerance, activePartId, getOrCreateMask, pushUndo]
  );

  const handleBrushStart = useCallback(() => {
    pushUndo(activePartId);
  }, [activePartId, pushUndo]);

  const handleBrushMove = useCallback(
    (x0: number, y0: number, x1: number, y1: number, erase: boolean) => {
      const mask = getOrCreateMask(activePartId);
      applyBrushStroke(
        mask,
        imgSize.width,
        imgSize.height,
        x0,
        y0,
        x1,
        y1,
        brushSize,
        erase ? 0 : 255
      );
      setMaskVersion((v) => v + 1);
    },
    [activePartId, brushSize, getOrCreateMask, imgSize.width, imgSize.height]
  );

  const handleBrushEnd = useCallback(() => {
    setMaskVersion((v) => v + 1);
  }, []);

  // Recompute pixel counts per part
  const maskCounts = useMemo(() => {
    void maskVersion;
    const counts: Record<string, number> = {};
    for (const part of parts) {
      counts[part.id] = countMaskPixels(masksRef.current[part.id]);
    }
    return counts;
  }, [parts, maskVersion]);

  // Compute composite recolored RGBA image
  const compositeData = useMemo(() => {
    void maskVersion;
    if (!sourceData || imgSize.width === 0 || imgSize.height === 0) return null;

    const layers = parts
      .map((part) => {
        const mask = masksRef.current[part.id];
        if (!mask) return null;
        const paint = getPaintById(part.paintId);
        const hex = paint?.hex ?? part.customHex ?? null;
        return {
          mask,
          hex,
          coverage: part.coverage,
          finish: part.finish,
          visible: part.visible,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return compositeRecoloredImage(
      sourceData,
      imgSize.width,
      imgSize.height,
      layers,
      true
    );
  }, [sourceData, imgSize.width, imgSize.height, parts, maskVersion]);

  // Part CRUD
  const handleAddPart = () => {
    const id = `part-${Date.now()}`;
    const color = GUIDE_COLORS[parts.length % GUIDE_COLORS.length];
    const next: PartLayer = {
      id,
      name: `Part ${parts.length + 1}`,
      paintId: null,
      coverage: 80,
      finish: 'matte',
      visible: true,
      guideColor: color,
    };
    setParts((prev) => [...prev, next]);
    setActivePartId(id);
  };

  const handleRenamePart = (id: string, name: string) => {
    setParts((prev) => prev.map((p) => (p.id === id ? { ...p, name } : p)));
  };

  const handleDeletePart = (id: string) => {
    setParts((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (activePartId === id && next.length > 0) {
        setActivePartId(next[0].id);
      }
      return next;
    });
    delete masksRef.current[id];
    setMaskVersion((v) => v + 1);
  };

  const handleToggleVisibility = (id: string) => {
    setParts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, visible: !p.visible } : p))
    );
  };

  const handleUpdatePart = (id: string, patch: Partial<PartLayer>) => {
    setParts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  };

  const handleAssignPaint = (paint: Paint) => {
    const autoFinish = paint.metallic
      ? 'metallic'
      : paint.type === 'wash' || paint.type === 'glaze'
      ? 'wash'
      : 'matte';
    handleUpdatePart(activePartId, {
      paintId: paint.id,
      customHex: null,
      finish: autoFinish,
    });
  };

  const handleAssignCustomHex = (hex: string) => {
    handleUpdatePart(activePartId, {
      paintId: null,
      customHex: hex,
    });
  };

  const handleClearPaint = () => {
    handleUpdatePart(activePartId, {
      paintId: null,
      customHex: null,
    });
  };

  // Export clean composite PNG (without split line or SAM dots)
  const handleExportPng = () => {
    if (!compositeData || imgSize.width === 0) return;
    const off = document.createElement('canvas');
    off.width = imgSize.width;
    off.height = imgSize.height;
    const ctx = off.getContext('2d');
    if (!ctx) return;
    ctx.putImageData(
      new ImageData(new Uint8ClampedArray(compositeData), imgSize.width, imgSize.height),
      0,
      0
    );
    const link = document.createElement('a');
    link.download = 'mini-paint-studio-scheme.png';
    link.href = off.toDataURL('image/png');
    link.click();
  };

  // Scheme Snapshots (localStorage)
  const handleSaveScheme = (name: string) => {
    if (!compositeData || imgSize.width === 0) return;
    // Generate compact thumbnail (max 340px) for localStorage friendliness
    const thumbScale = Math.min(1, 340 / Math.max(imgSize.width, imgSize.height));
    const tw = Math.max(1, Math.round(imgSize.width * thumbScale));
    const th = Math.max(1, Math.round(imgSize.height * thumbScale));

    const srcOff = document.createElement('canvas');
    srcOff.width = imgSize.width;
    srcOff.height = imgSize.height;
    srcOff
      .getContext('2d')!
      .putImageData(
        new ImageData(new Uint8ClampedArray(compositeData), imgSize.width, imgSize.height),
        0,
        0
      );

    const thumb = document.createElement('canvas');
    thumb.width = tw;
    thumb.height = th;
    thumb.getContext('2d')!.drawImage(srcOff, 0, 0, tw, th);

    const entry: SavedScheme = {
      id: `scheme-${Date.now()}`,
      name,
      createdAt: new Date().toISOString(),
      imageSignature,
      thumbnailDataUrl: thumb.toDataURL('image/jpeg', 0.82),
      parts: parts.map((p) => ({
        partId: p.id,
        partName: p.name,
        paintId: p.paintId,
        customHex: p.customHex ?? null,
        coverage: p.coverage,
        finish: p.finish,
        visible: p.visible,
      })),
    };

    const next = [entry, ...savedSchemes];
    setSavedSchemes(next);
    persistSavedSchemes(next);
  };

  const handleLoadScheme = (scheme: SavedScheme) => {
    setParts((prev) =>
      prev.map((part) => {
        const match =
          scheme.parts.find((sp) => sp.partId === part.id) ??
          scheme.parts.find(
            (sp) => sp.partName.toLowerCase() === part.name.toLowerCase()
          );
        if (!match) return part;
        return {
          ...part,
          paintId: match.paintId,
          customHex: match.customHex ?? null,
          coverage: match.coverage,
          finish: match.finish,
          visible: match.visible,
        };
      })
    );
  };

  const handleDeleteScheme = (id: string) => {
    const next = savedSchemes.filter((s) => s.id !== id);
    setSavedSchemes(next);
    persistSavedSchemes(next);
  };

  const activePartPainted = Boolean(
    activePart?.paintId || activePart?.customHex
  );

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#151619] text-zinc-100">
      <TopBar
        samStatus={samStatus}
        onUploadFile={handleUploadFile}
        onLoadDemo={handleLoadDemo}
        onEnableAi={handleEnableAi}
        showSplitCompare={showSplitCompare}
        onToggleSplitCompare={() => setShowSplitCompare((v) => !v)}
        savedSchemeCount={savedSchemes.length}
        onOpenSchemeCompare={() => setShowSchemeModal(true)}
        onExportPng={handleExportPng}
      />

      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left Workbench Column: Tools + Parts */}
        <aside className="flex w-full shrink-0 flex-col border-b border-[#2a2d36] bg-[#1a1c22] lg:w-[270px] lg:border-b-0 lg:border-r">
          <ToolRail
            tool={tool}
            onSelectTool={handleSelectTool}
            brushSize={brushSize}
            onChangeBrushSize={setBrushSize}
            wandTolerance={wandTolerance}
            onChangeWandTolerance={setWandTolerance}
            canUndo={undoStack.length > 0}
            onUndo={handleUndo}
            onClearActiveMask={handleClearActiveMask}
            activePartName={activePart?.name ?? 'Part'}
          />
          <PartsPanel
            parts={parts}
            activePartId={activePartId}
            maskCounts={maskCounts}
            onSelectPart={setActivePartId}
            onAddPart={handleAddPart}
            onRenamePart={handleRenamePart}
            onDeletePart={handleDeletePart}
            onToggleVisibility={handleToggleVisibility}
            onUpdatePart={handleUpdatePart}
          />
        </aside>

        {/* Center Canvas */}
        <MiniCanvas
          width={imgSize.width}
          height={imgSize.height}
          sourceData={sourceData}
          compositeData={compositeData}
          activePartMask={masksRef.current[activePartId] ?? null}
          activePartPainted={activePartPainted}
          activePartGuideColor={activePart?.guideColor ?? '#38bdf8'}
          activePartName={activePart?.name ?? 'Part'}
          tool={tool}
          brushSize={brushSize}
          showSplitCompare={showSplitCompare}
          samStatus={samStatus}
          samPoints={samPoints}
          samPreviewMask={samPreviewMask}
          onAddSamPoint={(pt) => {
            if (samStatus.state === 'idle') triggerAiEncode();
            setSamPoints((prev) => [...prev, pt]);
          }}
          onUndoSamPoint={() => setSamPoints((prev) => prev.slice(0, -1))}
          onClearSamPoints={() => {
            setSamPoints([]);
            setSamPreviewMask(null);
          }}
          onApplySamMask={handleApplySamMask}
          onWandClick={handleWandClick}
          onBrushStart={handleBrushStart}
          onBrushMove={handleBrushMove}
          onBrushEnd={handleBrushEnd}
          canvasRefOut={canvasRef}
        />

        {/* Right Workbench Column: Real Paint Browser & Recipe */}
        <aside className="flex w-full shrink-0 flex-col border-t border-[#2a2d36] bg-[#1a1c22] lg:w-[360px] lg:border-l lg:border-t-0">
          <div className="grid grid-cols-2 border-b border-[#2a2d36]">
            <button
              type="button"
              onClick={() => setRightTab('paints')}
              className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold transition cursor-pointer ${
                rightTab === 'paints'
                  ? 'border-b-2 border-amber-400 bg-[#1e2129] text-amber-300'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              Real Paints
            </button>
            <button
              type="button"
              onClick={() => setRightTab('recipe')}
              className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold transition cursor-pointer ${
                rightTab === 'recipe'
                  ? 'border-b-2 border-amber-400 bg-[#1e2129] text-amber-300'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Paint Recipe
            </button>
          </div>

          {rightTab === 'paints' && activePart ? (
            <PaintPickerPanel
              activePart={activePart}
              onAssignPaint={handleAssignPaint}
              onAssignCustomHex={handleAssignCustomHex}
              onClearPaint={handleClearPaint}
            />
          ) : (
            <RecipePanel parts={parts} onExportPng={handleExportPng} />
          )}
        </aside>
      </main>

      <SchemeCompareModal
        open={showSchemeModal}
        onClose={() => setShowSchemeModal(false)}
        schemes={savedSchemes}
        onSaveCurrent={handleSaveScheme}
        onLoadScheme={handleLoadScheme}
        onDeleteScheme={handleDeleteScheme}
      />
    </div>
  );
}
