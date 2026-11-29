import { encodeFrame, type EncodedFrame } from './encode';

/** Capture the current video frame. Never mirrored, whatever the preview shows. */
export function grabFrame(
  video: HTMLVideoElement,
  target?: { width: number; height: number },
  quality?: number,
): Promise<EncodedFrame> {
  const srcW = video.videoWidth;
  const srcH = video.videoHeight;
  if (!srcW || !srcH) return Promise.reject(new Error('The camera has not delivered a frame yet.'));
  return encodeFrame(video, srcW, srcH, target?.width ?? srcW, target?.height ?? srcH, quality);
}
