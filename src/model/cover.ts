import type { Project } from './types';

/** The frame id to show as the film's cover: the chosen one while it is still on the timeline, else the first. */
export function coverFrameId(p: Pick<Project, 'frames' | 'coverFrameId'>): string | null {
  if (p.coverFrameId && p.frames.some((f) => f.id === p.coverFrameId)) return p.coverFrameId;
  return p.frames[0]?.id ?? null;
}
