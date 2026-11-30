export interface WatermarkRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Icon width as a share of the framed output width. */
export const WATERMARK_SCALE = 0.09;
/** Gap from the top and right edges as a share of the framed output width. */
export const WATERMARK_MARGIN = 0.035;

/** Top-right placement inside a `destW`×`destH` frame, keeping the icon's aspect. */
export function watermarkRect(destW: number, destH: number, iconW: number, iconH: number): WatermarkRect {
  const margin = destW * WATERMARK_MARGIN;
  // Never let a very wide or short frame push the icon past its edges.
  const width = Math.max(1, Math.min(destW * WATERMARK_SCALE, (destH - margin * 2) * (iconW / iconH)));
  const height = width * (iconH / iconW);
  return { x: destW - margin - width, y: margin, width, height };
}

let icon: ImageBitmap | null = null;
let loading: Promise<ImageBitmap> | null = null;

/** Fetch the Clayframe mark once and keep it for every later draw. */
export function loadWatermark(): Promise<ImageBitmap> {
  loading ??= fetch(`${import.meta.env.BASE_URL}icon-192.png`)
    .then((r) => {
      if (!r.ok) throw new Error('Could not load the watermark.');
      return r.blob();
    })
    .then((b) => createImageBitmap(b))
    .then((bmp) => (icon = bmp))
    .catch((err) => {
      loading = null;
      throw err;
    });
  return loading;
}

/**
 * Draw the mark in the top-right of a `destW`×`destH` frame whose top-left is
 * at `origin` (the framed image, not any letterbox bars). Does nothing until
 * `loadWatermark` has resolved.
 */
export function drawWatermark(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  destW: number,
  destH: number,
  origin: { x: number; y: number } = { x: 0, y: 0 },
): void {
  if (!icon) return;
  const r = watermarkRect(destW, destH, icon.width, icon.height);
  ctx.drawImage(icon, origin.x + r.x, origin.y + r.y, r.width, r.height);
}
