export interface EncodedFrame {
  image: Blob;
  thumb: Blob;
  width: number;
  height: number;
}

export const THUMB_WIDTH = 192;
export const JPEG_QUALITY = 0.92;

type Canvas2D = OffscreenCanvas | HTMLCanvasElement;

/**
 * Draw `source` letterboxed into a `width`×`height` frame and encode it as a
 * full-size JPEG plus a timeline thumbnail.
 */
export async function encodeFrame(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  width: number,
  height: number,
  quality = JPEG_QUALITY,
): Promise<EncodedFrame> {
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  const scale = Math.min(width / srcW, height / srcH);
  const dw = srcW * scale;
  const dh = srcH * scale;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source, (width - dw) / 2, (height - dh) / 2, dw, dh);
  const image = await toJpeg(canvas, quality);
  const thumb = await encodeThumb(canvas, width, height);
  return { image, thumb, width, height };
}

/** Timeline thumbnail for an image that is already frame-sized. */
export function encodeThumb(source: CanvasImageSource, width: number, height: number): Promise<Blob> {
  const thumbH = Math.max(1, Math.round((height / width) * THUMB_WIDTH));
  const small = makeCanvas(THUMB_WIDTH, thumbH);
  (small.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D)
    .drawImage(source, 0, 0, THUMB_WIDTH, thumbH);
  return toJpeg(small, 0.7);
}

export function makeCanvas(width: number, height: number): Canvas2D {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  return Object.assign(document.createElement('canvas'), { width, height });
}

export function toJpeg(canvas: Canvas2D, quality: number): Promise<Blob> {
  if ('convertToBlob' in canvas) return canvas.convertToBlob({ type: 'image/jpeg', quality });
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode frame'))), 'image/jpeg', quality));
}
