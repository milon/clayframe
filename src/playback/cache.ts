import { getImage } from '../storage/db';

/** Decoded frames at display size. Only a window around the playhead is kept. */
export class BitmapCache {
  private pending = new Map<string, Promise<ImageBitmap | null>>();
  private ready = new Map<string, ImageBitmap>();

  constructor(private width: number) {}

  peek(id: string): ImageBitmap | undefined {
    return this.ready.get(id);
  }

  get(id: string): Promise<ImageBitmap | null> {
    let p = this.pending.get(id);
    if (!p) {
      p = getImage(id)
        .then((blob) => (blob ? createImageBitmap(blob, { resizeWidth: this.width, resizeQuality: 'medium' }) : null))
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
