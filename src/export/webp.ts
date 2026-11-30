import { keyBitmap } from './chroma';
import { ExportCancelled } from './download';
import { filterBitmap } from './filter';
import type { GifExportOptions } from './gif';
import { gifSteps } from './gifplan';
import { decode } from './mp4';
import { drawWatermark, loadWatermark } from './watermark';

/** True when this browser can encode a still WebP (needed to build an animated one). */
export function webpEncodeSupported(): boolean {
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    return c.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
}

/**
 * Encode the film as a looping animated WebP. Each shot (with holds) is one frame;
 * duration comes from the same plan as GIF. Crop, chroma and watermark match video export.
 */
export async function exportWebp(o: GifExportOptions): Promise<Blob> {
  if (!webpEncodeSupported()) throw new Error('This browser cannot encode WebP.');
  if (o.watermark) await loadWatermark();

  const { width, height } = o.size;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const steps = gifSteps(o.seq, o.fps);
  const frames: { bitstream: Uint8Array; duration: number }[] = [];
  let done = 0;

  for (const step of steps) {
    if (o.signal?.aborted) throw new ExportCancelled();
    let bmp = await decode(step.id, o.size, o.crop);
    if (o.chroma) bmp = await keyBitmap(bmp, o.chroma);
    bmp = await filterBitmap(bmp, step.filter);
    ctx.drawImage(bmp, 0, 0, width, height);
    bmp.close();
    if (o.watermark) drawWatermark(ctx, width, height);

    const blob = await canvasToWebp(canvas);
    frames.push({
      bitstream: stripWebpRiff(new Uint8Array(await blob.arrayBuffer())),
      duration: step.delayCs * 10,
    });
    done += step.frames;
    o.onProgress(done, o.seq.length);
    await new Promise((r) => setTimeout(r, 0));
  }
  if (o.signal?.aborted) throw new ExportCancelled();
  return muxAnimatedWebp(frames, width, height);
}

function canvasToWebp(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('WebP encode failed.'))), 'image/webp', 0.85);
  });
}

/** Drop the outer RIFF/WEBP wrapper so the payload can sit inside an ANMF chunk. */
export function stripWebpRiff(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 12) throw new Error('WebP frame was empty.');
  const tag = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  if (tag !== 'RIFF' || webp !== 'WEBP') throw new Error('Canvas did not produce a WebP frame.');
  return bytes.subarray(12);
}

/** Build a VP8X + ANIM + ANMF animated WebP from already-encoded frame bitstreams. */
export function muxAnimatedWebp(
  frames: { bitstream: Uint8Array; duration: number }[],
  width: number,
  height: number,
): Blob {
  const chunks: Uint8Array[] = [];
  const vp8x = new Uint8Array(10);
  vp8x[0] = 0x02; // animation
  writeU24(vp8x, 4, width - 1);
  writeU24(vp8x, 7, height - 1);
  chunks.push(chunk('VP8X', vp8x));

  const anim = new Uint8Array(6);
  writeU32(anim, 0, 0xff000000); // opaque black bgcolor
  writeU16(anim, 4, 0); // loop forever
  chunks.push(chunk('ANIM', anim));

  for (const frame of frames) {
    const anmf = new Uint8Array(16 + frame.bitstream.length);
    writeU24(anmf, 0, 0);
    writeU24(anmf, 3, 0);
    writeU24(anmf, 6, width - 1);
    writeU24(anmf, 9, height - 1);
    writeU24(anmf, 12, Math.min(0xffffff, Math.max(1, frame.duration)));
    anmf[15] = 0;
    anmf.set(frame.bitstream, 16);
    chunks.push(chunk('ANMF', anmf));
  }

  const bodyLen = chunks.reduce((n, c) => n + c.length, 4);
  const out = new Uint8Array(8 + bodyLen);
  out.set([0x52, 0x49, 0x46, 0x46], 0);
  writeU32(out, 4, bodyLen);
  out.set([0x57, 0x45, 0x42, 0x50], 8);
  let off = 12;
  for (const c of chunks) {
    out.set(c, off);
    off += c.length;
  }
  return new Blob([out], { type: 'image/webp' });
}

function chunk(fourcc: string, data: Uint8Array): Uint8Array {
  const size = data.length;
  const pad = size & 1;
  const out = new Uint8Array(8 + size + pad);
  for (let i = 0; i < 4; i++) out[i] = fourcc.charCodeAt(i);
  writeU32(out, 4, size);
  out.set(data, 8);
  return out;
}

function writeU16(buf: Uint8Array, offset: number, value: number): void {
  buf[offset] = value & 0xff;
  buf[offset + 1] = (value >>> 8) & 0xff;
}

function writeU24(buf: Uint8Array, offset: number, value: number): void {
  buf[offset] = value & 0xff;
  buf[offset + 1] = (value >>> 8) & 0xff;
  buf[offset + 2] = (value >>> 16) & 0xff;
}

function writeU32(buf: Uint8Array, offset: number, value: number): void {
  buf[offset] = value & 0xff;
  buf[offset + 1] = (value >>> 8) & 0xff;
  buf[offset + 2] = (value >>> 16) & 0xff;
  buf[offset + 3] = (value >>> 24) & 0xff;
}
