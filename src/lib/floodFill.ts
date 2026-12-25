/**
 * Magic Wand flood fill on RGBA image data using luminance + RGB tolerance.
 * Returns a Uint8Array mask (0 or 255) of width * height.
 */
export function magicWandFill(
  imageData: Uint8ClampedArray,
  width: number,
  height: number,
  startX: number,
  startY: number,
  tolerance: number // 0..100
): Uint8Array {
  const sx = Math.max(0, Math.min(width - 1, Math.round(startX)));
  const sy = Math.max(0, Math.min(height - 1, Math.round(startY)));

  const mask = new Uint8Array(width * height);
  const visited = new Uint8Array(width * height);

  const seedIdx = (sy * width + sx) * 4;
  const seedR = imageData[seedIdx];
  const seedG = imageData[seedIdx + 1];
  const seedB = imageData[seedIdx + 2];

  // Map 0..100 tolerance to Euclidean RGB distance threshold (0..180)
  const maxDistSq = Math.pow((tolerance / 100) * 165, 2);

  const stack = new Int32Array(width * height);
  let sp = 0;
  const startFlat = sy * width + sx;
  stack[sp++] = startFlat;
  visited[startFlat] = 1;

  while (sp > 0) {
    const idx = stack[--sp];
    const pIdx = idx * 4;
    const dr = imageData[pIdx] - seedR;
    const dg = imageData[pIdx + 1] - seedG;
    const db = imageData[pIdx + 2] - seedB;
    const distSq = dr * dr + dg * dg + db * db;

    if (distSq > maxDistSq) continue;

    mask[idx] = 255;

    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) {
      const n = idx - 1;
      if (!visited[n]) {
        visited[n] = 1;
        stack[sp++] = n;
      }
    }
    if (x < width - 1) {
      const n = idx + 1;
      if (!visited[n]) {
        visited[n] = 1;
        stack[sp++] = n;
      }
    }
    if (y > 0) {
      const n = idx - width;
      if (!visited[n]) {
        visited[n] = 1;
        stack[sp++] = n;
      }
    }
    if (y < height - 1) {
      const n = idx + width;
      if (!visited[n]) {
        visited[n] = 1;
        stack[sp++] = n;
      }
    }
  }

  return mask;
}

/**
 * Paint or erase a circular brush stroke between (x0, y0) and (x1, y1) on a mask.
 */
export function applyBrushStroke(
  mask: Uint8Array,
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  radius: number,
  value: 0 | 255
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(dist / Math.max(1, radius * 0.35)));
  const rSq = radius * radius;

  for (let s = 0; s <= steps; s++) {
    const cx = x0 + (dx * s) / steps;
    const cy = y0 + (dy * s) / steps;
    const minX = Math.max(0, Math.floor(cx - radius));
    const maxX = Math.min(width - 1, Math.ceil(cx + radius));
    const minY = Math.max(0, Math.floor(cy - radius));
    const maxY = Math.min(height - 1, Math.ceil(cy + radius));

    for (let y = minY; y <= maxY; y++) {
      const dy2 = (y - cy) * (y - cy);
      const row = y * width;
      for (let x = minX; x <= maxX; x++) {
        const dx2 = (x - cx) * (x - cx);
        if (dx2 + dy2 <= rSq) {
          mask[row + x] = value;
        }
      }
    }
  }
}

export function mergeMask(
  target: Uint8Array,
  addition: Uint8Array,
  mode: 'add' | 'subtract' | 'replace' = 'add'
): Uint8Array {
  const next = new Uint8Array(target.length);
  if (mode === 'replace') {
    next.set(addition);
    return next;
  }
  for (let i = 0; i < target.length; i++) {
    if (mode === 'add') {
      next[i] = target[i] > addition[i] ? target[i] : addition[i];
    } else {
      next[i] = addition[i] > 127 ? 0 : target[i];
    }
  }
  return next;
}

export function countMaskPixels(mask: Uint8Array | undefined): number {
  if (!mask) return 0;
  let c = 0;
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] > 127) c++;
  }
  return c;
}
