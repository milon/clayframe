import { camera } from './camera';
import { playback } from './playback';
import { createStore } from './store';
import { capture, studio } from './studio';
import { announce } from './ui';

export interface IntervalState {
  running: boolean;
  /** Seconds between shots. */
  seconds: number;
  /** When the next shot is due (ms since epoch), while running. */
  nextAt: number | null;
  /** Shots taken since this run started. */
  taken: number;
}

const KEY = 'clayframe.interval';
export const MIN_INTERVAL = 1;
export const MAX_INTERVAL = 3600;

export const interval = createStore<IntervalState>({
  running: false,
  seconds: clampSeconds(Number(localStorage.getItem(KEY)) || 5),
  nextAt: null,
  taken: 0,
});

let timer: ReturnType<typeof setTimeout> | undefined;

export function clampSeconds(n: number): number {
  return Math.max(MIN_INTERVAL, Math.min(MAX_INTERVAL, Math.round(n)));
}

export function setIntervalSeconds(n: number): void {
  const seconds = clampSeconds(n);
  localStorage.setItem(KEY, String(seconds));
  interval.set({ seconds });
  if (interval.get().running) schedule(Date.now() + seconds * 1000);
}

export function startInterval(): void {
  if (interval.get().running || camera.get().status !== 'on' || !studio.get().project) return;
  interval.set({ running: true, taken: 0 });
  announce(`Shooting every ${interval.get().seconds} seconds`);
  schedule(Date.now() + interval.get().seconds * 1000);
}

export function stopInterval(): void {
  clearTimeout(timer);
  if (!interval.get().running) return;
  interval.set({ running: false, nextAt: null });
  announce('Interval stopped');
}

export function toggleInterval(): void {
  if (interval.get().running) stopInterval();
  else startInterval();
}

function schedule(at: number): void {
  clearTimeout(timer);
  interval.set({ nextAt: at });
  timer = setTimeout(() => void tick(at), Math.max(0, at - Date.now()));
}

async function tick(due: number): Promise<void> {
  if (!interval.get().running) return;
  // Skip a beat rather than shoot over playback.
  if (!playback.get().playing) {
    await capture();
    if (!interval.get().running) return;
    if (studio.get().error) {
      stopInterval();
      return;
    }
    interval.set((s) => ({ taken: s.taken + 1 }));
  }
  // Keep to the planned rhythm; if a shot overran, wait a full interval from now.
  const period = interval.get().seconds * 1000;
  const next = due + period;
  schedule(next > Date.now() ? next : Date.now() + period);
}

camera.subscribe((s) => {
  if (s.status !== 'on') stopInterval();
});
