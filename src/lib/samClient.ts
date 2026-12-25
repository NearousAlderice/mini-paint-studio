import type { SamPoint, SamStatus } from '../types';

export interface SamMaskResult {
  mask: Uint8Array;
  width: number;
  height: number;
  score: number;
}

export class SamWorkerClient {
  private worker: Worker | null = null;
  private onStatus: (status: SamStatus) => void;
  private onMask: (result: SamMaskResult) => void;

  constructor(
    onStatus: (status: SamStatus) => void,
    onMask: (result: SamMaskResult) => void
  ) {
    this.onStatus = onStatus;
    this.onMask = onMask;
  }

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(
        new URL('../workers/sam.worker.ts', import.meta.url),
        { type: 'module' }
      );
      this.worker.onmessage = (event: MessageEvent) => {
        const data = event.data;
        if (data?.type === 'status') {
          this.onStatus(data.status as SamStatus);
        } else if (data?.type === 'mask') {
          this.onMask({
            mask: data.mask as Uint8Array,
            width: data.width as number,
            height: data.height as number,
            score: data.score as number,
          });
        }
      };
      this.worker.onerror = (err) => {
        this.onStatus({
          state: 'error',
          backend: 'idle',
          progress: 0,
          message: `Worker error: ${err.message || 'Failed to start AI worker'}`,
        });
      };
    }
    return this.worker;
  }

  encodeImage(imageDataUrl: string, width: number, height: number): void {
    this.ensureWorker().postMessage({
      type: 'encode',
      imageDataUrl,
      width,
      height,
    });
  }

  decodePoints(points: SamPoint[], width: number, height: number): void {
    if (!this.worker) return;
    this.worker.postMessage({
      type: 'decode',
      points,
      width,
      height,
    });
  }

  dispose(): void {
    this.worker?.terminate();
    this.worker = null;
  }
}
