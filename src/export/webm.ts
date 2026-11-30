import { filterCacheKey } from '../model/filter';
import { drawContain } from '../playback/player';
import { keyBitmap } from './chroma';
import { ExportCancelled } from './download';
import { filterBitmap } from './filter';
import { decode, exportSlot, type VideoExportOptions } from './mp4';
import { drawWatermark, loadWatermark } from './watermark';

const MIME_TYPES = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];

export function recorderMimeType(): string | null {
  if (typeof MediaRecorder === 'undefined' || typeof HTMLCanvasElement.prototype.captureStream !== 'function') return null;
  return MIME_TYPES.find((m) => MediaRecorder.isTypeSupported(m)) ?? null;
}

/**
 * Record the film by painting it onto a canvas. MediaRecorder timestamps by
 * wall clock, so this takes as long as the film and the tab must stay visible.
 */
export async function exportWebm(o: VideoExportOptions): Promise<Blob> {
  const mimeType = recorderMimeType();
  if (!mimeType) throw new Error('This browser cannot record video.');

  const canvas = Object.assign(document.createElement('canvas'), { width: o.size.width, height: o.size.height });
  const ctx = canvas.getContext('2d')!;
  const stream = canvas.captureStream(0);
  const track = stream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack;

  const bitrate = Math.round(Math.min(25_000_000, Math.max(2_000_000, o.size.width * o.size.height * o.fps * 0.2)));
  const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: bitrate });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const stopped = new Promise<void>((resolve) => { rec.onstop = () => resolve(); });

  if (o.watermark) await loadWatermark();
  const load = async (id: string, filter: ReturnType<typeof exportSlot>['filter']) => {
    let bmp = await decode(id, o.size, o.crop);
    if (o.chroma) bmp = await keyBitmap(bmp, o.chroma);
    return filterBitmap(bmp, filter);
  };

  // Decode ahead so drawing each frame is instant when its time comes.
  const slots = o.seq.map(exportSlot);
  const unique = [...new Map(slots.map((s) => [filterCacheKey(s.id, s.filter), s])).values()];
  const bitmaps = new Map<string, ImageBitmap>();
  try {
    for (const slot of unique) {
      if (o.signal?.aborted) throw new ExportCancelled();
      bitmaps.set(filterCacheKey(slot.id, slot.filter), await load(slot.id, slot.filter));
      if (bitmaps.size >= 64) break;
    }

    rec.start();
    const frameMs = 1000 / o.fps;
    const t0 = performance.now();
    for (let i = 0; i < slots.length; i++) {
      if (o.signal?.aborted) throw new ExportCancelled();
      const slot = slots[i];
      const key = filterCacheKey(slot.id, slot.filter);
      let bmp = bitmaps.get(key);
      if (!bmp) {
        bmp = await load(slot.id, slot.filter);
        bitmaps.set(key, bmp);
      }
      drawContain(ctx, bmp, canvas.width, canvas.height);
      if (o.watermark) drawWatermark(ctx, canvas.width, canvas.height);
      track.requestFrame();
      o.onProgress(i + 1, slots.length);
      // Release frames that won't be shown again.
      const stillNeeded = slots.slice(i + 1).some((s) => filterCacheKey(s.id, s.filter) === key);
      if (!stillNeeded) {
        bitmaps.get(key)?.close();
        bitmaps.delete(key);
      }
      const wait = t0 + (i + 1) * frameMs - performance.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    }
    // A recording ends at its last frame's start, so repeat it once to give
    // the final frame its full time on screen. Only a changed canvas is
    // recorded, hence the redraw onto itself.
    ctx.drawImage(canvas, 0, 0);
    track.requestFrame();
    await new Promise((r) => setTimeout(r, 50));
    rec.stop();
    await stopped;
    return new Blob(chunks, { type: mimeType.split(';')[0] });
  } finally {
    if (rec.state !== 'inactive') rec.stop();
    track.stop();
    bitmaps.forEach((b) => b.close());
  }
}
