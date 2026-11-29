import type { FrameRef } from '../model/types';

export interface SeqFrame {
  id: string;
  /** Position in the timeline, for highlighting. */
  index: number;
}

/** One entry per output frame, holds expanded, optionally starting at timeline index `from`. */
export function sequence(frames: FrameRef[], from = 0, to = frames.length): SeqFrame[] {
  const out: SeqFrame[] = [];
  for (let i = Math.max(0, from); i < Math.min(frames.length, to); i++) {
    for (let h = 0; h < frames[i].hold; h++) out.push({ id: frames[i].id, index: i });
  }
  return out;
}

/** Ids to have decoded when showing `seq[i]`: the next `ahead`, wrapping when looping. */
export function lookahead(seq: SeqFrame[], i: number, ahead: number, loop: boolean): Set<string> {
  const keep = new Set<string>();
  const n = Math.min(ahead, seq.length);
  for (let k = 0; k < n; k++) {
    const j = i + k;
    if (j < seq.length) keep.add(seq[j].id);
    else if (loop) keep.add(seq[j % seq.length].id);
  }
  return keep;
}
