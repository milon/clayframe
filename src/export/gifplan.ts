import { normalizeFilter, type FrameFilter } from '../model/filter';

/** Expanded frames above which a GIF gets large and slow to encode. */
export const GIF_WARN_FRAMES = 300;

export interface GifStep {
  id: string;
  filter: FrameFilter;
  /** Expanded frames this step covers (a shot and its holds). */
  frames: number;
  /** Display time in hundredths of a second. */
  delayCs: number;
}

export type GifSeqFrame = { id: string; filter?: FrameFilter };

/** True when a film with this many expanded frames deserves a size warning. */
export function gifTooLong(expandedFrames: number): boolean {
  return expandedFrames > GIF_WARN_FRAMES;
}

export function gifWarning(expandedFrames: number): string | null {
  return gifTooLong(expandedFrames)
    ? `This film is ${expandedFrames} frames with holds expanded. Animated GIF/WebP that long get very large and are slow to encode; pick a smaller size or export MP4.`
    : null;
}

/**
 * Collapse runs of the same shot + filter into one GIF frame whose delay covers the run.
 * Delays come from cumulative time, so rounding to hundredths of a second does
 * not drift. Viewers treat delays under 2cs as 10cs, so each step is at least 2.
 */
export function gifSteps(seq: Array<string | GifSeqFrame>, fps: number): GifStep[] {
  const slots = seq.map((s) => (typeof s === 'string'
    ? { id: s, filter: 'none' as FrameFilter }
    : { id: s.id, filter: normalizeFilter(s.filter) }));
  const steps: GifStep[] = [];
  let elapsedCs = 0;
  let done = 0;
  for (let i = 0; i < slots.length; ) {
    let j = i + 1;
    while (j < slots.length && slots[j].id === slots[i].id && slots[j].filter === slots[i].filter) j++;
    done += j - i;
    const end = Math.round((done * 100) / fps);
    const delayCs = Math.max(2, end - elapsedCs);
    elapsedCs += delayCs;
    steps.push({ id: slots[i].id, filter: slots[i].filter, frames: j - i, delayCs });
    i = j;
  }
  return steps;
}
