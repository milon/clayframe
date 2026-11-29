import type { FrameRef } from '../model/types';

export interface Snapshot {
  frames: FrameRef[];
  selected: number;
}

export function createHistory(limit = 200) {
  let past: Snapshot[] = [];
  let future: Snapshot[] = [];
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((l) => l());

  return {
    push(prev: Snapshot) {
      past.push(prev);
      if (past.length > limit) past.shift();
      future = [];
      notify();
    },
    undo(current: Snapshot): Snapshot | null {
      const prev = past.pop();
      if (!prev) return null;
      future.push(current);
      notify();
      return prev;
    },
    redo(current: Snapshot): Snapshot | null {
      const next = future.pop();
      if (!next) return null;
      past.push(current);
      notify();
      return next;
    },
    reset() {
      past = [];
      future = [];
      notify();
    },
    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const history = createHistory();
