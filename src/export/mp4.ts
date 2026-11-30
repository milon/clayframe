import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import type { CropRect } from '../model/aspect';
import type { ChromaKey } from '../model/chroma';
import { normalizeFilter, type FrameFilter } from '../model/filter';
import { getImage } from '../storage/db';
import { prepareAudio, type AudioExportInput, type EncodedAudio } from './audio';
import { keyBitmap } from './chroma';
import { ExportCancelled } from './download';
import { filterBitmap } from './filter';
import { drawWatermark, loadWatermark } from './watermark';
import type { ExportSize } from './size';

export type ExportSlot = { id: string; filter?: FrameFilter };

export interface VideoExportOptions {
  /** Frame ids (or id+filter slots) with holds expanded. */
  seq: Array<string | ExportSlot>;
  fps: number;
  size: ExportSize;
  /** Center crop in source pixels before scaling to `size`. */
  crop?: CropRect;
  /** Composite the Clayframe mark top-right on every frame. */
  watermark?: boolean;
  /** Key this color out of each exported frame, composited on black. Stored frames stay as they are. */
  chroma?: ChromaKey;
  /** The film's audio bed. MP4 muxes it in when the browser can encode AAC. */
  audio?: AudioExportInput;
  /** Something the user should know about the finished file, such as audio that was left out. */
  onWarning?: (message: string) => void;
  onProgress: (done: number, total: number) => void;
  signal?: AbortSignal;
}

// H.264 High at increasing levels, then Main and Baseline for encoders without High.
const CODECS = ['avc1.640028', 'avc1.640032', 'avc1.640033', 'avc1.4d0028', 'avc1.42001f'];

export function mp4Supported(): boolean {
  return typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';
}

export async function pickConfig(size: ExportSize, fps: number): Promise<VideoEncoderConfig | null> {
  if (!mp4Supported()) return null;
  const bitrate = Math.round(Math.min(40_000_000, Math.max(2_000_000, size.width * size.height * fps * 0.25)));
  for (const codec of CODECS) {
    const config: VideoEncoderConfig = { codec, width: size.width, height: size.height, bitrate, framerate: fps };
    try {
      const { supported } = await VideoEncoder.isConfigSupported(config);
      if (supported) return config;
    } catch {
      // Try the next profile.
    }
  }
  return null;
}

export async function exportMp4(o: VideoExportOptions): Promise<Blob> {
  const config = await pickConfig(o.size, o.fps);
  if (!config) throw new Error('This browser cannot encode H.264 video. Export WebM instead.');

  // Without an AAC encoder (or a readable clip) the film is still exported, as video only.
  let audio: EncodedAudio | null = null;
  if (o.audio) {
    const prepared = await prepareAudio(o.audio, o.seq.length / o.fps, o.signal);
    if ('audio' in prepared) audio = prepared.audio;
    else o.onWarning?.(prepared.warning);
  }
  if (o.signal?.aborted) throw new ExportCancelled();

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width: o.size.width, height: o.size.height, frameRate: o.fps },
    ...(audio ? { audio: { codec: 'aac' as const, numberOfChannels: audio.numberOfChannels, sampleRate: audio.sampleRate } } : {}),
    fastStart: 'in-memory',
  });
  let failure: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => { failure = e instanceof Error ? e : new Error(String(e)); },
  });
  encoder.configure(config);

  const frameUs = 1_000_000 / o.fps;
  const keyEvery = Math.max(1, Math.round(o.fps * 2));
  let bmp: ImageBitmap | null = null;
  let bmpKey = '';
  const mark = o.watermark ? await markCanvas(o.size) : null;

  try {
    for (let i = 0; i < o.seq.length; i++) {
      if (o.signal?.aborted) throw new ExportCancelled();
      if (failure) throw failure;
      const slot = exportSlot(o.seq[i]);
      const key = `${slot.id}:${slot.filter}`;
      if (!bmp || key !== bmpKey) {
        bmp?.close();
        bmp = await decode(slot.id, o.size, o.crop);
        if (o.chroma) bmp = await keyBitmap(bmp, o.chroma);
        bmp = await filterBitmap(bmp, slot.filter);
        if (mark) bmp = await withWatermark(bmp, mark);
        bmpKey = key;
      }
      const frame = new VideoFrame(bmp as ImageBitmap, { timestamp: Math.round(i * frameUs), duration: Math.round(frameUs) });
      encoder.encode(frame, { keyFrame: i % keyEvery === 0 });
      frame.close();
      // Keep the encoder queue short so the film isn't held in memory at once.
      while (encoder.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 4));
      o.onProgress(i + 1, o.seq.length);
    }
    await encoder.flush();
    if (failure) throw failure;
    audio?.chunks.forEach(({ chunk, meta }) => muxer.addAudioChunk(chunk, meta));
    muxer.finalize();
    return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  } finally {
    bmp?.close();
    if (encoder.state !== 'closed') encoder.close();
  }
}

async function markCanvas(size: ExportSize): Promise<CanvasRenderingContext2D> {
  await loadWatermark();
  return Object.assign(document.createElement('canvas'), { width: size.width, height: size.height }).getContext('2d')!;
}

/** Replace `bmp` with a copy that has the Clayframe mark drawn on it. */
async function withWatermark(bmp: ImageBitmap, ctx: CanvasRenderingContext2D): Promise<ImageBitmap> {
  const { width, height } = ctx.canvas;
  ctx.drawImage(bmp, 0, 0, width, height);
  drawWatermark(ctx, width, height);
  bmp.close();
  return createImageBitmap(ctx.canvas);
}

export async function decode(id: string, size: ExportSize, crop?: CropRect): Promise<ImageBitmap> {
  const blob = await getImage(id);
  if (!blob) throw new Error('A frame is missing from storage.');
  const opts = { resizeWidth: size.width, resizeHeight: size.height, resizeQuality: 'high' as const };
  if (crop && (crop.x !== 0 || crop.y !== 0 || crop.width > 0)) {
    return createImageBitmap(blob, crop.x, crop.y, crop.width, crop.height, opts);
  }
  return createImageBitmap(blob, opts);
}

export function exportSlot(s: string | ExportSlot): { id: string; filter: FrameFilter } {
  return typeof s === 'string'
    ? { id: s, filter: 'none' }
    : { id: s.id, filter: normalizeFilter(s.filter) };
}
