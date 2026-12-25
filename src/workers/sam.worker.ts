import {
  AutoProcessor,
  env,
  RawImage,
  SamModel,
  Tensor,
} from '@huggingface/transformers';
import type { SamBackend, SamPoint } from '../types';

// Use Hugging Face Hub + browser Cache API (no local /models server needed on GitHub Pages)
env.allowLocalModels = false;
env.useBrowserCache = true;
// GitHub Pages does not serve COOP/COEP headers for SharedArrayBuffer; avoid threaded WASM warnings
if (!self.crossOriginIsolated && env.backends?.onnx?.wasm) {
  env.backends.onnx.wasm.numThreads = 1;
}

const MODEL_ID = 'Xenova/slimsam-77-uniform';

type IncomingMessage =
  | { type: 'init' }
  | { type: 'encode'; imageDataUrl: string; width: number; height: number }
  | { type: 'decode'; points: SamPoint[]; width: number; height: number };

let model: any = null;
let processor: any = null;
let activeBackend: SamBackend = 'idle';

let cachedEmbeddings: any = null;
let cachedOriginalSizes: any = null;
let cachedReshapedInputSizes: any = null;

async function detectWebGpu(): Promise<boolean> {
  try {
    const nav = self.navigator as Navigator & {
      gpu?: { requestAdapter: () => Promise<unknown | null> };
    };
    if (!nav?.gpu) return false;
    const adapter = await nav.gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

async function ensureModelLoaded(): Promise<void> {
  if (model && processor) return;

  const hasWebGpu = await detectWebGpu();
  const preferredDevice: SamBackend = hasWebGpu ? 'webgpu' : 'wasm';

  self.postMessage({
    type: 'status',
    status: {
      state: 'loading',
      backend: preferredDevice,
      progress: 5,
      message: `Loading SlimSAM (${preferredDevice.toUpperCase()})…`,
    },
  });

  const progressTracker = new Map<string, { loaded: number; total: number }>();
  const progress_callback = (info: any) => {
    if (info?.file && typeof info.loaded === 'number' && typeof info.total === 'number' && info.total > 0) {
      progressTracker.set(info.file, { loaded: info.loaded, total: info.total });
      let loaded = 0;
      let total = 0;
      for (const v of progressTracker.values()) {
        loaded += v.loaded;
        total += v.total;
      }
      const pct = Math.min(98, Math.max(5, Math.round((loaded / total) * 100)));
      self.postMessage({
        type: 'status',
        status: {
          state: 'loading',
          backend: preferredDevice,
          progress: pct,
          message: `Downloading SlimSAM (${pct}% · cached locally in browser)`,
        },
      });
    }
  };

  try {
    processor = await AutoProcessor.from_pretrained(MODEL_ID);
    model = await SamModel.from_pretrained(MODEL_ID, {
      device: preferredDevice,
      dtype: preferredDevice === 'webgpu' ? 'fp32' : 'q8',
      progress_callback,
    });
    activeBackend = preferredDevice;
  } catch (err) {
    if (preferredDevice === 'webgpu') {
      // Automatic fallback to WASM CPU
      self.postMessage({
        type: 'status',
        status: {
          state: 'loading',
          backend: 'wasm',
          progress: 10,
          message: 'WebGPU unavailable — falling back to WASM CPU…',
        },
      });
      processor = await AutoProcessor.from_pretrained(MODEL_ID);
      model = await SamModel.from_pretrained(MODEL_ID, {
        device: 'wasm',
        dtype: 'q8',
        progress_callback,
      });
      activeBackend = 'wasm';
    } else {
      throw err;
    }
  }
}

async function encodeImage(imageDataUrl: string): Promise<void> {
  await ensureModelLoaded();

  self.postMessage({
    type: 'status',
    status: {
      state: 'encoding',
      backend: activeBackend,
      progress: 100,
      message: `Encoding miniature photo (${activeBackend.toUpperCase()})…`,
    },
  });

  const rawImage = await RawImage.fromURL(imageDataUrl);
  const processed = await processor(rawImage);
  cachedOriginalSizes = processed.original_sizes;
  cachedReshapedInputSizes = processed.reshaped_input_sizes;
  cachedEmbeddings = await model.get_image_embeddings(processed);

  self.postMessage({
    type: 'status',
    status: {
      state: 'ready',
      backend: activeBackend,
      progress: 100,
      message: `AI Ready (${activeBackend.toUpperCase()}) — Left-click add · Right-click subtract`,
    },
  });
}

async function decodePoints(
  points: SamPoint[],
  width: number,
  height: number
): Promise<void> {
  if (!model || !processor || !cachedEmbeddings || !cachedOriginalSizes || !cachedReshapedInputSizes) {
    throw new Error('Image has not been encoded yet.');
  }

  if (points.length === 0) {
    const empty = new Uint8Array(width * height);
    self.postMessage({ type: 'mask', mask: empty, width, height, score: 0 }, [empty.buffer]);
    return;
  }

  self.postMessage({
    type: 'status',
    status: {
      state: 'decoding',
      backend: activeBackend,
      progress: 100,
      message: 'Segmenting part…',
    },
  });

  const origH = Number(cachedOriginalSizes.data?.[0] ?? height);
  const origW = Number(cachedOriginalSizes.data?.[1] ?? width);
  const reshapedH = Number(cachedReshapedInputSizes.data?.[0] ?? origH);
  const reshapedW = Number(cachedReshapedInputSizes.data?.[1] ?? origW);

  const scaleX = reshapedW / origW;
  const scaleY = reshapedH / origH;

  const coords = new Float32Array(points.length * 2);
  const labels = new BigInt64Array(points.length);
  for (let i = 0; i < points.length; i++) {
    coords[i * 2] = points[i].x * origW * scaleX;
    coords[i * 2 + 1] = points[i].y * origH * scaleY;
    labels[i] = BigInt(points[i].label);
  }

  const input_points = new Tensor('float32', coords, [1, 1, points.length, 2]);
  const input_labels = new Tensor('int64', labels, [1, 1, points.length]);

  const outputs = await model({
    ...cachedEmbeddings,
    input_points,
    input_labels,
  });

  const masks = await processor.post_process_masks(
    outputs.pred_masks,
    cachedOriginalSizes,
    cachedReshapedInputSizes
  );

  // Choose the highest IoU scoring mask candidate
  const scores: Float32Array = outputs.iou_scores.data;
  let bestIdx = 0;
  let bestScore = scores[0] ?? 0;
  for (let i = 1; i < scores.length; i++) {
    if (scores[i] > bestScore) {
      bestScore = scores[i];
      bestIdx = i;
    }
  }

  const maskTensor = masks[0][0]; // shape: [numMasks, H, W]
  const numMasks = maskTensor.dims[0];
  const maskH = maskTensor.dims[1];
  const maskW = maskTensor.dims[2];
  const safeBest = Math.min(bestIdx, numMasks - 1);
  const maskData = maskTensor.data;
  const offset = safeBest * maskH * maskW;

  const outMask = new Uint8Array(width * height);
  if (maskW === width && maskH === height) {
    for (let i = 0; i < width * height; i++) {
      outMask[i] = maskData[offset + i] ? 255 : 0;
    }
  } else {
    for (let y = 0; y < height; y++) {
      const sy = Math.min(maskH - 1, Math.floor((y / height) * maskH));
      for (let x = 0; x < width; x++) {
        const sx = Math.min(maskW - 1, Math.floor((x / width) * maskW));
        outMask[y * width + x] = maskData[offset + sy * maskW + sx] ? 255 : 0;
      }
    }
  }

  self.postMessage(
    { type: 'mask', mask: outMask, width, height, score: bestScore },
    [outMask.buffer]
  );

  self.postMessage({
    type: 'status',
    status: {
      state: 'ready',
      backend: activeBackend,
      progress: 100,
      message: `AI Ready (${activeBackend.toUpperCase()}) — Left-click add · Right-click subtract`,
    },
  });
}

self.onmessage = async (event: MessageEvent<IncomingMessage>) => {
  const msg = event.data;
  try {
    if (msg.type === 'init') {
      await ensureModelLoaded();
      self.postMessage({
        type: 'status',
        status: {
          state: 'ready',
          backend: activeBackend,
          progress: 100,
          message: `Model loaded (${activeBackend.toUpperCase()})`,
        },
      });
    } else if (msg.type === 'encode') {
      await encodeImage(msg.imageDataUrl);
    } else if (msg.type === 'decode') {
      await decodePoints(msg.points, msg.width, msg.height);
    }
  } catch (err: any) {
    const message = err?.message || String(err);
    self.postMessage({
      type: 'status',
      status: {
        state: 'error',
        backend: activeBackend,
        progress: 0,
        message: `AI Segmentation error: ${message}. Magic Wand & Brush still work.`,
      },
    });
  }
};
