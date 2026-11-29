import type { FrameRef } from './types';

export const MAX_HOLD = 8;

export function insertAt(frames: FrameRef[], index: number, id: string): FrameRef[] {
  return insertManyAt(frames, index, [id]);
}

export function insertManyAt(frames: FrameRef[], index: number, ids: string[]): FrameRef[] {
  const next = frames.slice();
  next.splice(clampIndex(index, frames.length), 0, ...ids.map((id) => ({ id, hold: 1 })));
  return next;
}

export function removeAt(frames: FrameRef[], index: number): FrameRef[] {
  return frames.filter((_, i) => i !== index);
}

export function duplicateAt(frames: FrameRef[], index: number): FrameRef[] {
  if (!frames[index]) return frames;
  const next = frames.slice();
  next.splice(index + 1, 0, { ...frames[index] });
  return next;
}

export function move(frames: FrameRef[], from: number, to: number): FrameRef[] {
  if (!frames[from]) return frames;
  const next = frames.slice();
  const [item] = next.splice(from, 1);
  next.splice(clampIndex(to, next.length), 0, item);
  return next;
}

export function setHold(frames: FrameRef[], index: number, hold: number): FrameRef[] {
  const clamped = Math.max(1, Math.min(MAX_HOLD, Math.round(hold)));
  return frames.map((f, i) => (i === index ? { ...f, hold: clamped } : f));
}

/** One entry per output frame, with holds expanded. */
export function expand(frames: FrameRef[]): string[] {
  return frames.flatMap((f) => Array<string>(f.hold).fill(f.id));
}

export function frameCount(frames: FrameRef[]): number {
  return frames.reduce((n, f) => n + f.hold, 0);
}

export function durationSeconds(frames: FrameRef[], fps: number): number {
  return fps > 0 ? frameCount(frames) / fps : 0;
}

function clampIndex(index: number, length: number): number {
  return Math.max(0, Math.min(length, index));
}
