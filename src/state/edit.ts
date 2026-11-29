import { duplicateAt, move, removeAt, setHold } from '../model/timeline';
import { editFrames, select, studio } from './studio';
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

export function deleteSelected(): Promise<void> {
  return editFrames((frames, selected) => {
    if (selected < 0 || !frames[selected]) return null;
    announce(`Frame ${selected + 1} deleted`);
    return { frames: removeAt(frames, selected), selected: selected > 0 ? selected - 1 : frames.length > 1 ? 0 : -1 };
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
  return editFrames((frames, selected) => {
    const i = index ?? selected;
    const f = frames[i];
    if (!f) return null;
    const next = setHold(frames, i, f.hold + delta);
    return next[i].hold === f.hold ? null : { frames: next, selected: i };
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
