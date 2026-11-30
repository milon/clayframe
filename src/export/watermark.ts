export interface WatermarkRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Icon width as a share of the framed output width. */
export const WATERMARK_SCALE = 0.055;
/** Gap from the top and right edges, in destination pixels. */
export const WATERMARK_MARGIN_PX = 20;
/** How strongly the mark sits on the frame. */
export const WATERMARK_OPACITY = 0.2;

/** Raster size used when decoding the SVG mark. */
const MARK_SIZE = 256;

/** Top-right placement inside a `destW`×`destH` frame, keeping the icon's aspect. */
export function watermarkRect(destW: number, destH: number, iconW: number, iconH: number): WatermarkRect {
  const margin = Math.min(WATERMARK_MARGIN_PX, Math.max(0, Math.floor(Math.min(destW, destH) / 4)));
  // Never let a very wide or short frame push the icon past its edges.
  const width = Math.max(1, Math.min(destW * WATERMARK_SCALE, destW - margin * 2, (destH - margin * 2) * (iconW / iconH)));
  const height = width * (iconH / iconW);
  return { x: destW - margin - width, y: margin, width, height };
}

let icon: ImageBitmap | null = null;
let loading: Promise<ImageBitmap> | null = null;

/** Fetch the borderless Clayframe mark once and keep it for every later draw. */
export function loadWatermark(): Promise<ImageBitmap> {
  loading ??= loadMark(`${import.meta.env.BASE_URL}mark-dark.svg`)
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
  ctx.save();
  ctx.globalAlpha = WATERMARK_OPACITY;
  ctx.drawImage(icon, origin.x + r.x, origin.y + r.y, r.width, r.height);
  ctx.restore();
}

/**
 * Decode the SVG via <img>, then paint it onto a canvas. Browsers often give SVG
 * images a 0×0 bitmap size, so createImageBitmap(img) alone is not reliable.
 */
function loadMark(url: string): Promise<ImageBitmap> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = MARK_SIZE;
        canvas.height = MARK_SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not load the watermark.'));
          return;
        }
        ctx.drawImage(img, 0, 0, MARK_SIZE, MARK_SIZE);
        resolve(createImageBitmap(canvas));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Could not load the watermark.'));
    img.src = url;
  });
}
