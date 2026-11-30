import { DEFAULT_CHROMA, type ChromaKey } from '../model/chroma';
import { createStore } from './store';

export type GridStyle = 'thirds' | 'center' | 'golden' | '6x4';
export type CaptureRotation = 0 | 90 | 180 | 270;

export interface ViewState {
  onion: boolean;
  onionCount: number;
  onionOpacity: number;
  /** Extra falloff so older onion layers fade faster (1 = linear). */
  onionFalloff: number;
  difference: boolean;
  grid: boolean;
  gridStyle: GridStyle;
  crosshair: boolean;
  mirror: boolean;
  /** Baked into captures (not just the live preview). */
  captureRotation: CaptureRotation;
  captureFlip: boolean;
  /** Make `chromaColor` transparent in the live view, stills, playback and video export (stored frames are untouched). */
  chroma: boolean;
  chromaColor: string;
  chromaTolerance: number;
}

const KEY = 'clayframe.view';

const defaults: ViewState = {
  onion: true,
  onionCount: 1,
  onionOpacity: 0.4,
  onionFalloff: 1,
  difference: false,
  grid: false,
  gridStyle: 'thirds',
  crosshair: false,
  mirror: false,
  captureRotation: 0,
  captureFlip: false,
  chroma: false,
  chromaColor: DEFAULT_CHROMA.color,
  chromaTolerance: DEFAULT_CHROMA.tolerance,
};

export const MAX_ONION = 5;

export const GRID_STYLES: { id: GridStyle; label: string }[] = [
  { id: 'thirds', label: 'Thirds' },
  { id: 'center', label: 'Center' },
  { id: 'golden', label: 'Golden' },
  { id: '6x4', label: '6×4' },
];

export const view = createStore<ViewState>({ ...defaults, ...load() });

view.subscribe((state) => localStorage.setItem(KEY, JSON.stringify(state)));

export function toggleView(key: 'onion' | 'difference' | 'grid' | 'crosshair' | 'mirror' | 'captureFlip' | 'chroma'): void {
  view.set((s) => ({ [key]: !s[key] }));
}

/** The active key, or undefined when keying is off. */
export function chromaKey(state: Pick<ViewState, 'chroma' | 'chromaColor' | 'chromaTolerance'> = view.get()): ChromaKey | undefined {
  return state.chroma ? { color: state.chromaColor, tolerance: state.chromaTolerance } : undefined;
}

export function cycleCaptureRotation(): void {
  const order: CaptureRotation[] = [0, 90, 180, 270];
  view.set((s) => ({ captureRotation: order[(order.indexOf(s.captureRotation) + 1) % order.length] }));
}

export function setCaptureRotation(rotation: CaptureRotation): void {
  view.set({ captureRotation: rotation });
}

export function stepOnionCount(delta: number): void {
  view.set((s) => ({ onionCount: Math.max(1, Math.min(MAX_ONION, s.onionCount + delta)) }));
}

function load(): Partial<ViewState> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<ViewState>;
    const gridStyle = GRID_STYLES.some((g) => g.id === raw.gridStyle) ? raw.gridStyle : defaults.gridStyle;
    const chromaColor = typeof raw.chromaColor === 'string' && /^#[0-9a-f]{6}$/i.test(raw.chromaColor)
      ? raw.chromaColor
      : defaults.chromaColor;
    const tol = Number(raw.chromaTolerance);
    const chromaTolerance = Number.isFinite(tol) ? Math.max(0, Math.min(1, tol)) : defaults.chromaTolerance;
    return { ...raw, gridStyle, chromaColor, chromaTolerance };
  } catch {
    return {};
  }
}
