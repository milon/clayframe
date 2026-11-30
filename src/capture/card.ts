import { cropRect, DEFAULT_CROP_ANCHOR, type AspectPreset, type CropAnchor } from '../model/aspect';
import { fitContain, layoutCard } from '../model/card';
import { encodeFrame, makeCanvas, type EncodedFrame } from './encode';

export interface CardStyle {
  text: string;
  fg: string;
  bg: string;
  /** Optional still, letterboxed over `bg`. Text (if any) is drawn on top. */
  photo?: CanvasImageSource | null;
  photoWidth?: number;
  photoHeight?: number;
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

const FONT = (size: number) => `600 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;

/** Paint a title card. Text is centered in the part of the frame the aspect mask keeps. */
export function drawCard(
  ctx: Ctx,
  width: number,
  height: number,
  style: CardStyle,
  aspect: AspectPreset = 'match',
  cropX: CropAnchor = DEFAULT_CROP_ANCHOR,
  cropY: CropAnchor = DEFAULT_CROP_ANCHOR,
): void {
  ctx.fillStyle = style.bg;
  ctx.fillRect(0, 0, width, height);

  const photo = style.photo;
  const pw = style.photoWidth ?? intrinsicWidth(photo);
  const ph = style.photoHeight ?? intrinsicHeight(photo);
  if (photo && pw > 0 && ph > 0) {
    const box = fitContain(pw, ph, width, height);
    ctx.drawImage(photo, box.x, box.y, box.width, box.height);
  }

  const text = style.text.trim();
  if (!text) return;

  const safe = cropRect(width, height, aspect, cropX, cropY);
  const area = safe.width > 0 ? safe : { x: 0, y: 0, width, height };
  const maxW = area.width * 0.84;
  const maxH = area.height * 0.7;
  const layout = layoutCard((t, size) => {
    ctx.font = FONT(size);
    return ctx.measureText(t).width;
  }, text, maxW, maxH);

  ctx.font = FONT(layout.fontSize);
  ctx.fillStyle = style.fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Soft shadow so light text stays readable on a busy photo.
  if (photo) {
    ctx.shadowColor = 'rgba(0,0,0,.65)';
    ctx.shadowBlur = Math.max(4, layout.fontSize * 0.12);
    ctx.shadowOffsetY = Math.max(1, layout.fontSize * 0.04);
  }
  const top = area.y + area.height / 2 - (layout.lines.length * layout.lineHeight) / 2;
  layout.lines.forEach((line, i) => {
    ctx.fillText(line, area.x + area.width / 2, top + layout.lineHeight * (i + 0.5));
  });
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
}

/** Render a card to a full-size JPEG and timeline thumbnail through the normal capture encoder. */
export async function renderCard(
  style: Omit<CardStyle, 'photo' | 'photoWidth' | 'photoHeight'>,
  width: number,
  height: number,
  aspect: AspectPreset,
  quality?: number,
  photo?: Blob | null,
  cropX: CropAnchor = DEFAULT_CROP_ANCHOR,
  cropY: CropAnchor = DEFAULT_CROP_ANCHOR,
): Promise<EncodedFrame> {
  let bitmap: ImageBitmap | null = null;
  try {
    if (photo) {
      bitmap = await createImageBitmap(photo);
    }
    const canvas = makeCanvas(width, height);
    drawCard(canvas.getContext('2d') as Ctx, width, height, {
      ...style,
      photo: bitmap,
      photoWidth: bitmap?.width,
      photoHeight: bitmap?.height,
    }, aspect, cropX, cropY);
    return encodeFrame(canvas, width, height, width, height, quality);
  } finally {
    bitmap?.close();
  }
}

function intrinsicWidth(source: CanvasImageSource | null | undefined): number {
  if (!source || typeof source === 'string') return 0;
  if ('naturalWidth' in source) return source.naturalWidth;
  if ('videoWidth' in source) return source.videoWidth;
  if ('width' in source) return Number(source.width) || 0;
  return 0;
}

function intrinsicHeight(source: CanvasImageSource | null | undefined): number {
  if (!source || typeof source === 'string') return 0;
  if ('naturalHeight' in source) return source.naturalHeight;
  if ('videoHeight' in source) return source.videoHeight;
  if ('height' in source) return Number(source.height) || 0;
  return 0;
}
