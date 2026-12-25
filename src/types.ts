export type BrandName = 'Citadel' | 'Vallejo' | 'The Army Painter';

export const ALLOWED_BRANDS: readonly BrandName[] = [
  'Citadel',
  'Vallejo',
  'The Army Painter',
] as const;

export type PaintType =
  | 'opaque'
  | 'contrast'
  | 'wash'
  | 'glaze'
  | 'ink'
  | 'primer'
  | 'technical';

export interface Paint {
  id: string;
  name: string;
  brand: BrandName;
  range: string;
  type: PaintType | string;
  hex: string;
  code?: string;
  metallic: boolean;
}

export type FinishMode = 'matte' | 'metallic' | 'wash';

export type ToolMode = 'ai' | 'wand' | 'brush' | 'eraser';

export interface SamPoint {
  /** Normalized 0..1 coordinates relative to image dimensions */
  x: number;
  y: number;
  /** 1 = positive (include), 0 = negative (exclude) */
  label: 0 | 1;
}

export interface PartLayer {
  id: string;
  name: string;
  /** Selected paint ID from the 3-brand catalogue, or null if unpainted */
  paintId: string | null;
  /** Optional custom hex if user picks a custom color */
  customHex?: string | null;
  /** 0..100 coverage/opacity (lower = Contrast/Speedpaint glaze, higher = Base coat) */
  coverage: number;
  finish: FinishMode;
  visible: boolean;
  /** Preview tint color shown when hovering/highlighting an unpainted mask */
  guideColor: string;
}

export interface SavedSchemePart {
  partId: string;
  partName: string;
  paintId: string | null;
  customHex?: string | null;
  coverage: number;
  finish: FinishMode;
  visible: boolean;
}

export interface SavedScheme {
  id: string;
  name: string;
  createdAt: string;
  imageSignature: string;
  thumbnailDataUrl: string;
  parts: SavedSchemePart[];
}

export type SamBackend = 'webgpu' | 'wasm' | 'idle';

export interface SamStatus {
  state: 'idle' | 'loading' | 'encoding' | 'ready' | 'decoding' | 'error';
  backend: SamBackend;
  progress: number; // 0..100
  message: string;
}

export interface PaintMatch {
  paint: Paint;
  deltaE: number;
  label: MatchQualityLabel;
}

export type MatchQualityLabel =
  | 'Exact'
  | 'Very close'
  | 'Close'
  | 'Approximate'
  | 'Distant';
