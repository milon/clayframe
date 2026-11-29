import type { BitmapCache } from './cache';
import { lookahead, type SeqFrame } from './sequence';

const AHEAD = 48;

export interface PlayOptions {
  seq: SeqFrame[];
  fps: number;
  loop: boolean;
  canvas: HTMLCanvasElement;
  cache: BitmapCache;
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

  const draw = (bmp: ImageBitmap) => drawContain(ctx, bmp, o.canvas.width, o.canvas.height);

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
    }
    if (i !== last) {
      last = i;
      const keep = lookahead(o.seq, i, AHEAD, o.loop);
      o.cache.trim(keep);
      keep.forEach((id) => void o.cache.get(id));
      const frame = o.seq[i];
      const ready = o.cache.peek(frame.id);
      if (ready) draw(ready);
      else void o.cache.get(frame.id).then((bmp) => { if (bmp && !stopped && last === i) draw(bmp); });
      o.onFrame?.(frame, i);
    }
    raf = requestAnimationFrame(tick);
  };

  // Decode the opening frames before the clock starts.
  const opening = lookahead(o.seq, 0, Math.min(AHEAD, 12), o.loop);
  void Promise.all([...opening].map((id) => o.cache.get(id))).then(() => {
    if (stopped) return;
    start = performance.now();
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
): void {
  const scale = Math.min(width / img.width, height / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h);
}
