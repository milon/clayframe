import { createStore } from './store';

export interface ViewState {
  onion: boolean;
  onionCount: number;
  onionOpacity: number;
  difference: boolean;
  grid: boolean;
  mirror: boolean;
}

const KEY = 'clayframe.view';

const defaults: ViewState = {
  onion: true,
  onionCount: 1,
  onionOpacity: 0.4,
  difference: false,
  grid: false,
  mirror: false,
};

export const MAX_ONION = 5;

export const view = createStore<ViewState>({ ...defaults, ...load() });

view.subscribe((state) => localStorage.setItem(KEY, JSON.stringify(state)));

export function toggleView(key: 'onion' | 'difference' | 'grid' | 'mirror'): void {
  view.set((s) => ({ [key]: !s[key] }));
}

export function stepOnionCount(delta: number): void {
  view.set((s) => ({ onionCount: Math.max(1, Math.min(MAX_ONION, s.onionCount + delta)) }));
}

function load(): Partial<ViewState> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<ViewState>;
  } catch {
    return {};
  }
}
