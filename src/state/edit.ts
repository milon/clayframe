import type { FrameFilter } from '../model/filter';
import {
  duplicateAt, move, removeAt, removeIndices, reverseRange, setFilterMany, setHold, setHoldMany,
} from '../model/timeline';
import { editFrames, select, selectedIndices, studio } from './studio';
import { announce } from './ui';

export function selectStep(delta: number): void {
  select(studio.get().selected + delta);
}

export function selectEnd(): void {
  select((studio.get().project?.frames.length ?? 0) - 1);
}

export function selectStart(): void {
  select(-1);
}

/** Delete every selected frame as one undo step. */
export function deleteSelected(): Promise<void> {
  return editFrames((frames, _selected, selection) => {
    const picked = selection.filter((i) => frames[i]);
    if (picked.length === 0) return null;
    const out = removeIndices(frames, picked);
    announce(picked.length === 1 ? `Frame ${picked[0] + 1} deleted` : `${picked.length} frames deleted`);
    return { frames: out, selected: picked[0] > 0 ? picked[0] - 1 : out.length > 0 ? 0 : -1 };
  });
}

export function deleteAt(index: number): Promise<void> {
  return editFrames((frames, selected) => {
    if (!frames[index]) return null;
    announce(`Frame ${index + 1} deleted`);
    return { frames: removeAt(frames, index), selected: index <= selected ? selected - 1 : selected };
  });
}

export function duplicateSelected(index?: number): Promise<void> {
  return editFrames((frames, selected) => {
    const i = index ?? selected;
    if (i < 0 || !frames[i]) return null;
    return { frames: duplicateAt(frames, i), selected: i + 1 };
  });
}

export function changeHold(delta: number, index?: number): Promise<void> {
  return editFrames((frames, selected, selection) => {
    if (index !== undefined) {
      const f = frames[index];
      if (!f) return null;
      const next = setHold(frames, index, f.hold + delta);
      return next[index].hold === f.hold ? null : { frames: next, selected: index };
    }
    const picked = selection.length > 0 ? selection : selected >= 0 ? [selected] : [];
    if (picked.length === 0) return null;
    if (picked.length === 1) {
      const i = picked[0];
      const f = frames[i];
      if (!f) return null;
      const next = setHold(frames, i, f.hold + delta);
      return next[i].hold === f.hold ? null : { frames: next, selected: i };
    }
    const hold = Math.max(1, Math.min(8, frames[picked[0]].hold + delta));
    return { frames: setHoldMany(frames, picked, hold), selected };
  });
}

/** Apply a look to every selected frame (or the primary frame alone). */
export function setSelectedFilter(filter: FrameFilter): Promise<void> {
  return editFrames((frames, selected, selection) => {
    const picked = selection.length > 0 ? selection : selected >= 0 ? [selected] : [];
    if (picked.length === 0) return null;
    const next = setFilterMany(frames, picked, filter);
    return next === frames ? null : { frames: next, selected };
  });
}

/** Reverse the current multi-selection (or the primary frame alone). */
export function reverseSelected(): Promise<void> {
  return editFrames((frames, selected, selection) => {
    const picked = selection.length > 0 ? selection : selectedIndices({ selected, selectedSet: [] });
    if (picked.length < 2) return null;
    const from = picked[0];
    const to = picked[picked.length - 1];
    announce(`Reversed frames ${from + 1}–${to + 1}`);
    return { frames: reverseRange(frames, from, to), selected: to, selectedSet: picked };
  });
}

export function moveSelected(delta: number): Promise<void> {
  return editFrames((frames, selected) => {
    const to = selected + delta;
    if (selected < 0 || to < 0 || to >= frames.length) return null;
    return { frames: move(frames, selected, to), selected: to };
  });
}

/** Drag-and-drop: `gap` 0 is before the first frame, `frames.length` after the last. */
export function moveToGap(from: number, gap: number): Promise<void> {
  return editFrames((frames) => {
    const to = gap > from ? gap - 1 : gap;
    if (to === from || !frames[from]) return null;
    return { frames: move(frames, from, to), selected: to };
  });
}

/** Shift-arrow: grow or shrink the selection by one frame from the anchor. */
export function extendSelection(delta: number): void {
  const { selected } = studio.get();
  if (selected < 0 && delta < 0) return;
  select(Math.max(0, selected + delta), 'range');
}
