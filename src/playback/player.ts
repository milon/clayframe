import type { BitmapCache } from './cache';
import { drawWatermark } from '../export/watermark';
import { lookahead, type SeqFrame } from './sequence';

const AHEAD = 48;

export interface PlayOptions {
  seq: SeqFrame[];
  fps: number;
  loop: boolean;
  canvas: HTMLCanvasElement;
  cache: BitmapCache;
  /** Draw the Clayframe mark over each frame. */
  watermark?: boolean;
  /** Held back until this settles along with the opening frames, so the clock and audio start together. */
  ready?: Promise<unknown>;
  /** The clock started: frame 0 is on screen now. */
  onStart?: () => void;
  /** A looping film went back to frame 0. */
  onLoop?: () => void;
  onFrame?: (frame: SeqFrame, i: number) => void;
  onEnd?: () => void;
}

/** Start playback. The frame shown is derived from elapsed time, so a slow decode never slows the film. */
export function play(o: PlayOptions): () => void {
  const ctx = o.canvas.getContext('2d')!;
  let start = performance.now();
  let last = -1;
  let raf = 0;
  let stopped = false;

  const draw = (bmp: ImageBitmap) => {
    const r = drawContain(ctx, bmp, o.canvas.width, o.canvas.height);
    if (o.watermark) drawWatermark(ctx, r.width, r.height, r);
  };

  const tick = (now: number) => {
    if (stopped) return;
    let i = Math.floor(((now - start) * o.fps) / 1000);
    if (i >= o.seq.length) {
      if (!o.loop) {
        o.onEnd?.();
        return;
      }
      start = now;
      i = 0;
      o.onLoop?.();
    }
    if (i !== last) {
      last = i;
      const keep = lookahead(o.seq, i, AHEAD, o.loop);
      o.cache.trim(keep);
      keep.forEach((id) => void o.cache.get(id));
      const frame = o.seq[i];
      const ready = o.cache.peek(frame.id, frame.filter);
      if (ready) draw(ready);
      else void o.cache.get(frame.id, frame.filter).then((bmp) => { if (bmp && !stopped && last === i) draw(bmp); });
      o.onFrame?.(frame, i);
    }
    raf = requestAnimationFrame(tick);
  };

  // Decode the opening frames before the clock starts.
  void Promise.all([
    ...o.seq.slice(0, Math.min(AHEAD, 12)).map((f) => o.cache.get(f.id, f.filter)),
    o.ready,
  ]).then(() => {
    if (stopped) return;
    start = performance.now();
    o.onStart?.();
    raf = requestAnimationFrame(tick);
  });

  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
  };
}

export function drawContain(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  img: ImageBitmap,
  width: number,
  height: number,
): { x: number; y: number; width: number; height: number } {
  const scale = Math.min(width / img.width, height / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  const x = (width - w) / 2;
  const y = (height - h) / 2;
  ctx.drawImage(img, x, y, w, h);
  return { x, y, width: w, height: h };
}
