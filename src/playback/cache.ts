import { keyBitmap } from '../export/chroma';
import { filterBitmap } from '../export/filter';
import type { CropRect } from '../model/aspect';
import type { ChromaKey } from '../model/chroma';
import { filterCacheKey, normalizeFilter, type FrameFilter } from '../model/filter';
import { getImage } from '../storage/db';

export interface BitmapCacheOptions {
  width: number;
  height?: number;
  crop?: CropRect;
  /** Key this color out of every decoded frame (on a copy). */
  chroma?: ChromaKey;
}

/** Decoded frames at display size. Only a window around the playhead is kept. */
export class BitmapCache {
  private pending = new Map<string, Promise<ImageBitmap | null>>();
  private ready = new Map<string, ImageBitmap>();
  private width: number;
  private height: number | undefined;
  private crop: CropRect | undefined;
  private chroma: ChromaKey | undefined;

  constructor(widthOrOpts: number | BitmapCacheOptions) {
    if (typeof widthOrOpts === 'number') {
      this.width = widthOrOpts;
    } else {
      this.width = widthOrOpts.width;
      this.height = widthOrOpts.height;
      this.crop = widthOrOpts.crop;
      this.chroma = widthOrOpts.chroma;
    }
  }

  peek(id: string, filter: FrameFilter = 'none'): ImageBitmap | undefined {
    return this.ready.get(filterCacheKey(id, normalizeFilter(filter)));
  }

  get(id: string, filter: FrameFilter = 'none'): Promise<ImageBitmap | null> {
    const look = normalizeFilter(filter);
    const key = filterCacheKey(id, look);
    let p = this.pending.get(key);
    if (!p) {
      p = getImage(id)
        .then((blob) => {
          if (!blob) return null;
          const opts = {
            resizeWidth: this.width,
            ...(this.height ? { resizeHeight: this.height } : {}),
            resizeQuality: 'medium' as const,
          };
          const c = this.crop;
          if (c && (c.x !== 0 || c.y !== 0 || c.width > 0)) {
            return createImageBitmap(blob, c.x, c.y, c.width, c.height, opts);
          }
          return createImageBitmap(blob, opts);
        })
        .then((bmp) => (bmp && this.chroma ? keyBitmap(bmp, this.chroma) : bmp))
        .then((bmp) => (bmp ? filterBitmap(bmp, look) : null))
        .then((bmp) => {
          if (bmp && this.pending.get(key) === p) this.ready.set(key, bmp);
          else bmp?.close();
          return bmp && this.ready.get(key) === bmp ? bmp : null;
        })
        .catch(() => null);
      this.pending.set(key, p);
    }
    return p;
  }

  /** Keep only `keep` cache keys; close everything else. */
  trim(keep: Set<string>): void {
    for (const id of this.pending.keys()) {
      if (keep.has(id)) continue;
      this.pending.delete(id);
      this.ready.get(id)?.close();
      this.ready.delete(id);
    }
  }

  clear(): void {
    this.trim(new Set());
  }
}
