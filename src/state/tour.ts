import { createStore } from './store';

const KEY = 'clayframe.tour';
const LEGACY_KEY = 'clayframe.onboarded';

export interface TourState {
  /** Open the guided tour overlay. */
  open: boolean;
  /** Zero-based step index while open. */
  step: number;
}

function seenBefore(): boolean {
  try {
    return localStorage.getItem(KEY) === '1' || localStorage.getItem(LEGACY_KEY) === '1';
  } catch {
    return false;
  }
}

export const tour = createStore<TourState>({
  open: false,
  step: 0,
});

/** Open the tour from the start (About / first film). */
export function startTour(): void {
  tour.set({ open: true, step: 0 });
}

/** Close and remember that the tour was finished or skipped. */
export function dismissTour(): void {
  tour.set({ open: false, step: 0 });
  try {
    localStorage.setItem(KEY, '1');
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // Ignore quota / private-mode failures.
  }
}

export function setTourStep(step: number): void {
  tour.set((s) => ({ ...s, step: Math.max(0, step) }));
}

/** True when this browser has never finished or skipped the tour. */
export function tourUnseen(): boolean {
  return !seenBefore();
}
