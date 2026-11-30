export interface ChromaKey {
  /** `#rrggbb` color to make transparent. */
  color: string;
  /** 0–1: how far a pixel may be from `color` and still be keyed out. */
  tolerance: number;
}

export const DEFAULT_CHROMA: ChromaKey = { color: '#00ff00', tolerance: 0.35 };

/** RGB distance (0–441) that `tolerance` 1 reaches. */
const REACH = 220;

export function parseColor(hex: string): [number, number, number] {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return [0, 255, 0];
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
}

/**
 * Key RGBA `data` in place: pixels close to the key color go transparent, with a
 * soft edge just beyond the tolerance. With `flatten`, the result is composited
 * on black and made opaque (video has no alpha).
 */
export function keyPixels(data: Uint8ClampedArray, key: ChromaKey, flatten = false): void {
  const [kr, kg, kb] = parseColor(key.color);
  const limit = Math.max(0, Math.min(1, key.tolerance)) * REACH;
  const soft = Math.max(8, limit * 0.3);
  for (let i = 0; i < data.length; i += 4) {
    const dr = data[i] - kr;
    const dg = data[i + 1] - kg;
    const db = data[i + 2] - kb;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    const keep = dist <= limit ? 0 : Math.min(1, (dist - limit) / soft);
    if (flatten) {
      data[i] *= keep;
      data[i + 1] *= keep;
      data[i + 2] *= keep;
      data[i + 3] = 255;
    } else {
      data[i + 3] *= keep;
    }
  }
}
