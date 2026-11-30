import { exportCrop, exportSize } from '../export/size';
import { loadWatermark } from '../export/watermark';
import { BitmapCache } from '../playback/cache';
import { play } from '../playback/player';
import { sequence } from '../playback/sequence';
import { settings } from './settings';
import { createStore } from './store';
import { studio } from './studio';

export interface PlaybackState {
  playing: boolean;
  loop: boolean;
  /** How many frames "play last" shows. */
  lastN: number;
  /** Show the selected frame instead of the live camera. */
  reviewing: boolean;
}

const KEY = 'clayframe.playback';

export const playback = createStore<PlaybackState>({
  playing: false,
  loop: false,
  lastN: 12,
  reviewing: false,
  ...load(),
});

playback.subscribe(({ loop, lastN }) => localStorage.setItem(KEY, JSON.stringify({ loop, lastN })));

let canvas: HTMLCanvasElement | null = null;
let stopFn: (() => void) | null = null;
let cache: BitmapCache | null = null;

export function setPlaybackCanvas(el: HTMLCanvasElement | null): void {
  canvas = el;
}

/** Play the whole film from the start, or just the frames leading up to the insertion point. */
export function startPlayback(mode: 'all' | 'last' = 'all'): void {
  const { project, selected } = studio.get();
  if (!project || !canvas || project.frames.length === 0) return;
  stopPlayback();

  const { loop, lastN } = playback.get();
  const end = mode === 'last' ? selected + 1 : project.frames.length;
  const from = mode === 'last' ? Math.max(0, end - lastN) : 0;
  const seq = sequence(project.frames, from, end);
  if (seq.length === 0) return;

  // The canvas is hidden until playback starts, so size it from the stage.
  const rect = (canvas.parentElement ?? canvas).getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(rect.width * dpr));
  canvas.height = Math.max(1, Math.round(rect.height * dpr));

  const srcW = project.width ?? canvas.width;
  const srcH = project.height ?? canvas.height;
  const crop = exportCrop(srcW, srcH, project.aspect);
  // Decode at the cropped aspect so drawContain letterboxes into the stage like the mask.
  const out = exportSize(srcW, srcH, 'original', project.aspect);
  const fit = Math.min(canvas.width / out.width, canvas.height / out.height);
  const decodeW = Math.max(2, Math.round(out.width * fit));
  const decodeH = Math.max(2, Math.round(out.height * fit));
  cache = new BitmapCache({
    width: decodeW,
    height: decodeH,
    crop: project.aspect === 'match' ? undefined : crop,
  });

  const watermark = settings.get().watermark;
  if (watermark) void loadWatermark().catch(() => {});

  const returnTo = selected;
  playback.set({ playing: true });
  stopFn = play({
    seq,
    fps: project.fps,
    loop: mode === 'all' && loop,
    canvas,
    cache,
    watermark,
    onFrame: (f) => studio.set({ playhead: f.index }),
    onEnd: () => {
      stopPlayback();
      if (mode === 'all') studio.set({ selected: returnTo });
    },
  });
}

export function stopPlayback(): void {
  stopFn?.();
  stopFn = null;
  cache?.clear();
  cache = null;
  if (playback.get().playing) playback.set({ playing: false });
  if (studio.get().playhead !== null) studio.set({ playhead: null });
}

export function togglePlayback(): void {
  if (playback.get().playing) stopPlayback();
  else startPlayback('all');
}

export function toggleLoop(): void {
  playback.set((s) => ({ loop: !s.loop }));
}

export function toggleReview(): void {
  playback.set((s) => ({ reviewing: !s.reviewing }));
}

function load(): Partial<PlaybackState> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<PlaybackState>;
    return { loop: !!raw.loop, lastN: Number(raw.lastN) || 12 };
  } catch {
    return {};
  }
}
