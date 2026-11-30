import { copyFrames, pasteFrames, rangeIndices, removeIndices } from '../model/timeline';
import type { FrameRef } from '../model/types';
import { editFrames, projectSession, studio } from './studio';
import { announce } from './ui';

interface Clip {
  /** Opening a film sweeps unused images, so a clip only lasts while the film stays open. */
  session: number;
  frames: FrameRef[];
}

// In-app only. Frames share their stored images by id, so a clip belongs to the open film.
let clip: Clip | null = null;

function count(n: number): string {
  return n === 1 ? '1 frame' : `${n} frames`;
}

export function copySelection(): void {
  const { project, selected, selectedSet } = studio.get();
  if (!project) return;
  const picked = copyFrames(project.frames, selectedSet.length > 0 ? selectedSet : [selected]);
  if (picked.length === 0) return;
  clip = { session: projectSession(), frames: picked };
  announce(`${count(picked.length)} copied`);
}

export function cutSelection(): Promise<void> {
  return editFrames((frames, _selected, selection) => {
    const project = studio.get().project;
    const picked = copyFrames(frames, selection);
    if (!project || picked.length === 0) return null;
    clip = { session: projectSession(), frames: picked };
    const out = removeIndices(frames, selection);
    announce(`${count(picked.length)} cut`);
    return { frames: out, selected: selection[0] > 0 ? selection[0] - 1 : out.length > 0 ? 0 : -1 };
  });
}

/** Insert the clipboard after the primary selection and select what was pasted. */
export function pasteClipboard(): Promise<void> {
  return editFrames((frames, selected) => {
    const project = studio.get().project;
    if (!project || !clip || clip.session !== projectSession() || clip.frames.length === 0) return null;
    const out = pasteFrames(frames, selected, clip.frames);
    const first = Math.min(selected + 1, frames.length);
    const last = first + clip.frames.length - 1;
    announce(`${count(clip.frames.length)} pasted`);
    return { frames: out, selected: last, selectedSet: rangeIndices(first, last) };
  });
}
