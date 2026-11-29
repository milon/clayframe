import { duplicateAt, move, removeAt, setHold } from '../model/timeline';
import { select, setFrames, studio } from './studio';

function frames() {
  return studio.get().project?.frames ?? [];
}

export function selectStep(delta: number): void {
  select(studio.get().selected + delta);
}

export function selectEnd(): void {
  select(frames().length - 1);
}

export function selectStart(): void {
  select(-1);
}

export async function deleteSelected(): Promise<void> {
  const { selected } = studio.get();
  if (selected < 0 || !frames()[selected]) return;
  await setFrames(removeAt(frames(), selected), selected - 1 >= 0 ? selected - 1 : frames().length > 1 ? 0 : -1);
}

export async function deleteAt(index: number): Promise<void> {
  if (!frames()[index]) return;
  const { selected } = studio.get();
  await setFrames(removeAt(frames(), index), index <= selected ? selected - 1 : selected);
}

export async function duplicateSelected(index = studio.get().selected): Promise<void> {
  if (index < 0 || !frames()[index]) return;
  await setFrames(duplicateAt(frames(), index), index + 1);
}

export async function changeHold(delta: number, index = studio.get().selected): Promise<void> {
  const f = frames()[index];
  if (!f) return;
  await setFrames(setHold(frames(), index, f.hold + delta), index);
}

export async function moveSelected(delta: number): Promise<void> {
  const { selected } = studio.get();
  const to = selected + delta;
  if (selected < 0 || to < 0 || to >= frames().length) return;
  await setFrames(move(frames(), selected, to), to);
}

/** Drag-and-drop: `to` is the gap index (0 = before the first frame). */
export async function moveToGap(from: number, gap: number): Promise<void> {
  const to = gap > from ? gap - 1 : gap;
  if (to === from || !frames()[from]) return;
  await setFrames(move(frames(), from, to), to);
}
