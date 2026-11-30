import type { CropRect } from '../model/aspect';
import { makeCanvas, toJpeg } from '../capture/encode';
import { getImage } from '../storage/db';

/**
 * Loads a stored frame as a JPEG blob. Without a crop the stored bytes are
 * returned untouched; with one, the crop is cut out at its original pixel
 * size (no scaling) and re-encoded. The last frame is cached so consecutive
 * holds of one shot are only processed once.
 */
export function frameLoader(crop: CropRect | null, quality: number): (id: string) => Promise<Blob> {
  let lastId = '';
  let last: Blob | null = null;
  return async (id) => {
    if (last && id === lastId) return last;
    const stored = await getImage(id);
    if (!stored) throw new Error('A frame is missing from storage.');
    const out = crop ? await cropJpeg(stored, crop, quality) : stored;
    lastId = id;
    last = out;
    return out;
  };
}

async function cropJpeg(blob: Blob, crop: CropRect, quality: number): Promise<Blob> {
  const bitmap = await createImageBitmap(blob);
  try {
    const canvas = makeCanvas(crop.width, crop.height);
    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
    ctx.drawImage(bitmap, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height);
    return await toJpeg(canvas, quality);
  } finally {
    bitmap.close();
  }
}
