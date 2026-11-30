import { makeCanvas } from '../capture/encode';
import { filterCss, type FrameFilter } from '../model/filter';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** A filtered copy of `bmp`; `bmp` is closed. Stored JPEGs are never rewritten. */
export async function filterBitmap(bmp: ImageBitmap, filter: FrameFilter): Promise<ImageBitmap> {
  if (filter === 'none') return bmp;
  const canvas = makeCanvas(bmp.width, bmp.height);
  const ctx = canvas.getContext('2d') as Ctx;
  ctx.filter = filterCss(filter);
  ctx.drawImage(bmp, 0, 0);
  ctx.filter = 'none';
  bmp.close();
  return createImageBitmap(canvas);
}
