import { makeCanvas } from '../capture/encode';
import { keyPixels, type ChromaKey } from '../model/chroma';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** A keyed copy of `bmp` composited on black; `bmp` is closed. Only the copy changes, never a stored frame. */
export async function keyBitmap(bmp: ImageBitmap, key: ChromaKey): Promise<ImageBitmap> {
  const canvas = makeCanvas(bmp.width, bmp.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true }) as Ctx;
  ctx.drawImage(bmp, 0, 0);
  bmp.close();
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  keyPixels(image.data, key, true);
  ctx.putImageData(image, 0, 0);
  return createImageBitmap(canvas);
}
