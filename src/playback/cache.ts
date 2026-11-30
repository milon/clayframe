import { keyBitmap } from '../export/chroma';
import type { CropRect } from '../model/aspect';
import type { ChromaKey } from '../model/chroma';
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

  peek(id: string): ImageBitmap | undefined {
    return this.ready.get(id);
  }

  get(id: string): Promise<ImageBitmap | null> {
    let p = this.pending.get(id);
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
        .then((bmp) => {
          if (bmp && this.pending.get(id) === p) this.ready.set(id, bmp);
          else bmp?.close();
          return bmp && this.ready.get(id) === bmp ? bmp : null;
        })
        .catch(() => null);
      this.pending.set(id, p);
    }
    return p;
  }

  /** Keep only `keep`; close everything else. */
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
