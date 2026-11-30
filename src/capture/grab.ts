import { view, type CaptureRotation } from '../state/view';
import { encodeFrame, type EncodedFrame } from './encode';

/** Capture the current video frame, applying capture rotation/flip (not preview-only mirror). */
export function grabFrame(
  video: HTMLVideoElement,
  target?: { width: number; height: number },
  quality?: number,
): Promise<EncodedFrame> {
  const srcW = video.videoWidth;
  const srcH = video.videoHeight;
  if (!srcW || !srcH) return Promise.reject(new Error('The camera has not delivered a frame yet.'));

  const { captureRotation, captureFlip } = view.get();
  const source = orientedSource(video, srcW, srcH, captureRotation, captureFlip);
  return encodeFrame(
    source.canvas,
    source.width,
    source.height,
    target?.width ?? source.width,
    target?.height ?? source.height,
    quality,
  );
}

function orientedSource(
  video: HTMLVideoElement,
  srcW: number,
  srcH: number,
  rotation: CaptureRotation,
  flip: boolean,
): { canvas: HTMLCanvasElement | OffscreenCanvas; width: number; height: number } {
  const swap = rotation === 90 || rotation === 270;
  const width = swap ? srcH : srcW;
  const height = swap ? srcW : srcH;
  const canvas = typeof OffscreenCanvas !== 'undefined'
    ? new OffscreenCanvas(width, height)
    : Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  ctx.translate(width / 2, height / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(video, -srcW / 2, -srcH / 2, srcW, srcH);
  return { canvas, width, height };
}
