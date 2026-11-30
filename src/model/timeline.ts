import { normalizeFilter, type FrameFilter } from './filter';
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

/**
 * Insert one stored image shown for `count` output frames. A hold tops out at
 * MAX_HOLD, so a longer stay becomes several entries of the same image.
 */
export function insertHeldAt(frames: FrameRef[], index: number, id: string, count: number): FrameRef[] {
  const refs: FrameRef[] = [];
  for (let left = Math.max(1, Math.round(count)); left > 0; left -= MAX_HOLD) {
    refs.push({ id, hold: Math.min(MAX_HOLD, left) });
  }
  const next = frames.slice();
  next.splice(clampIndex(index, frames.length), 0, ...refs);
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

export function setHoldMany(frames: FrameRef[], indices: Iterable<number>, hold: number): FrameRef[] {
  const set = new Set(indices);
  const clamped = Math.max(1, Math.min(MAX_HOLD, Math.round(hold)));
  return frames.map((f, i) => (set.has(i) ? { ...f, hold: clamped } : f));
}

/** Reverse the inclusive range [from, to]. */
export function reverseRange(frames: FrameRef[], from: number, to: number): FrameRef[] {
  if (frames.length === 0) return frames;
  const a = Math.max(0, Math.min(from, to));
  const b = Math.min(frames.length - 1, Math.max(from, to));
  if (a >= b) return frames;
  const next = frames.slice();
  const slice = next.slice(a, b + 1).reverse();
  next.splice(a, slice.length, ...slice);
  return next;
}

/** One entry per output frame, with holds expanded. */
export function expand(frames: FrameRef[]): string[] {
  return frames.flatMap((f) => Array<string>(f.hold).fill(f.id));
}

/** Expanded shots with the filter each output frame should use. */
export function expandSlots(frames: FrameRef[]): { id: string; filter: FrameFilter }[] {
  return frames.flatMap((f) => {
    const filter = normalizeFilter(f.filter);
    return Array.from({ length: f.hold }, () => ({ id: f.id, filter }));
  });
}

export function setFilterMany(frames: FrameRef[], indices: Iterable<number>, filter: FrameFilter): FrameRef[] {
  const set = new Set(indices);
  const next = normalizeFilter(filter);
  return frames.map((f, i) => {
    if (!set.has(i)) return f;
    if (next === 'none') {
      if (!f.filter || f.filter === 'none') return f;
      const { filter: _drop, ...rest } = f;
      return rest;
    }
    return { ...f, filter: next };
  });
}

export function frameCount(frames: FrameRef[]): number {
  return frames.reduce((n, f) => n + f.hold, 0);
}

export function durationSeconds(frames: FrameRef[], fps: number): number {
  return fps > 0 ? frameCount(frames) / fps : 0;
}

/** Sorted, de-duplicated indices that exist in a timeline of `length` frames. */
export function normalizeIndices(indices: Iterable<number>, length: number): number[] {
  return [...new Set(indices)].filter((i) => Number.isInteger(i) && i >= 0 && i < length).sort((a, b) => a - b);
}

/** Every index from `a` to `b`, inclusive, whichever way round they are given. */
export function rangeIndices(a: number, b: number): number[] {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
}

/** Add `index` to a selection, or drop it when already there. */
export function toggleIndex(indices: number[], index: number): number[] {
  return indices.includes(index) ? indices.filter((i) => i !== index) : [...indices, index].sort((a, b) => a - b);
}

/** Copies of the selected frames in timeline order. Images are shared by id, not duplicated. */
export function copyFrames(frames: FrameRef[], indices: Iterable<number>): FrameRef[] {
  return normalizeIndices(indices, frames.length).map((i) => ({ ...frames[i] }));
}

/** Insert copies of `clip` after `index` (-1 pastes at the start). */
export function pasteFrames(frames: FrameRef[], index: number, clip: FrameRef[]): FrameRef[] {
  if (clip.length === 0) return frames;
  const next = frames.slice();
  next.splice(clampIndex(index + 1, frames.length), 0, ...clip.map((f) => ({ ...f })));
  return next;
}

export function removeIndices(frames: FrameRef[], indices: Iterable<number>): FrameRef[] {
  const drop = new Set(normalizeIndices(indices, frames.length));
  return drop.size === 0 ? frames : frames.filter((_, i) => !drop.has(i));
}

function clampIndex(index: number, length: number): number {
  return Math.max(0, Math.min(length, index));
}
