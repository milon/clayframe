import { makeCanvas } from '../capture/encode';
import type { CropRect } from '../model/aspect';
import type { ChromaKey } from '../model/chroma';
import { keyBitmap } from './chroma';
import { ExportCancelled } from './download';
import { filterBitmap } from './filter';
import { gifSteps } from './gifplan';
import { decode, type ExportSlot } from './mp4';
import type { ExportSize } from './size';
import { drawWatermark, loadWatermark } from './watermark';

export interface GifExportOptions {
  /** Frame ids (or id+filter slots) with holds expanded. */
  seq: Array<string | ExportSlot>;
  fps: number;
  size: ExportSize;
  /** Center crop in source pixels before scaling to `size`. */
  crop?: CropRect;
  watermark?: boolean;
  chroma?: ChromaKey;
  onProgress: (done: number, total: number) => void;
  signal?: AbortSignal;
}

/**
 * Encode the film as a looping GIF. gifenc is loaded on first use so it never
 * weighs on the main bundle. Each shot (with its holds) is one GIF frame with
 * its own 256-color palette.
 */
export async function exportGif(o: GifExportOptions): Promise<Blob> {
  const { GIFEncoder, quantize, applyPalette } = await import('gifenc');
  if (o.watermark) await loadWatermark();

  const { width, height } = o.size;
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  const gif = GIFEncoder();
  const steps = gifSteps(o.seq, o.fps);

  let done = 0;
  for (const step of steps) {
    if (o.signal?.aborted) throw new ExportCancelled();
    let bmp = await decode(step.id, o.size, o.crop);
    if (o.chroma) bmp = await keyBitmap(bmp, o.chroma);
    bmp = await filterBitmap(bmp, step.filter);
    ctx.drawImage(bmp, 0, 0, width, height);
    bmp.close();
    if (o.watermark) drawWatermark(ctx, width, height);

    const { data } = ctx.getImageData(0, 0, width, height);
    const palette = quantize(data, 256, { format: 'rgb565' });
    gif.writeFrame(applyPalette(data, palette, 'rgb565'), width, height, { palette, delay: step.delayCs * 10, repeat: 0 });

    done += step.frames;
    o.onProgress(done, o.seq.length);
    // Quantizing is CPU heavy; let the progress bar and Cancel button breathe.
    await new Promise((r) => setTimeout(r, 0));
  }
  if (o.signal?.aborted) throw new ExportCancelled();
  gif.finish();
  return new Blob([gif.bytes() as Uint8Array<ArrayBuffer>], { type: 'image/gif' });
}
