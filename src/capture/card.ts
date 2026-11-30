import { cropRect } from '../model/aspect';
import { layoutCard } from '../model/card';
import type { AspectPreset } from '../model/aspect';
import { encodeFrame, makeCanvas, type EncodedFrame } from './encode';

export interface CardStyle {
  text: string;
  fg: string;
  bg: string;
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

const FONT = (size: number) => `600 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;

/** Paint a title card. Text is centered in the part of the frame the aspect mask keeps. */
export function drawCard(ctx: Ctx, width: number, height: number, style: CardStyle, aspect: AspectPreset = 'match'): void {
  ctx.fillStyle = style.bg;
  ctx.fillRect(0, 0, width, height);
  const text = style.text.trim();
  if (!text) return;

  const safe = cropRect(width, height, aspect);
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
  const top = area.y + area.height / 2 - (layout.lines.length * layout.lineHeight) / 2;
  layout.lines.forEach((line, i) => {
    ctx.fillText(line, area.x + area.width / 2, top + layout.lineHeight * (i + 0.5));
  });
}

/** Render a card to a full-size JPEG and timeline thumbnail through the normal capture encoder. */
export function renderCard(
  style: CardStyle,
  width: number,
  height: number,
  aspect: AspectPreset,
  quality?: number,
): Promise<EncodedFrame> {
  const canvas = makeCanvas(width, height);
  drawCard(canvas.getContext('2d') as Ctx, width, height, style, aspect);
  return encodeFrame(canvas, width, height, width, height, quality);
}
