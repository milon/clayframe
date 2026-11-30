import { createStore } from './store';

export type MobilePanel = 'film' | 'camera' | 'interval' | 'view';

export const ui = createStore({
  help: false,
  settings: false,
  about: false,
  announcement: '',
  /** Phone studio: which sidebar sheet is open (`null` = closed). */
  mobilePanel: null as MobilePanel | null,
});

export function toggleHelp(open = !ui.get().help): void {
  ui.set({ help: open });
}

export function toggleSettings(open = !ui.get().settings): void {
  ui.set({ settings: open });
}

export function toggleAbout(open = !ui.get().about): void {
  ui.set({ about: open });
}

export function setMobilePanel(panel: MobilePanel | null): void {
  ui.set({ mobilePanel: panel });
}

let clear: ReturnType<typeof setTimeout> | undefined;

/** Read a short status aloud to screen readers. */
export function announce(text: string): void {
  clearTimeout(clear);
  // Clearing first makes a repeated message ("Frame 3 deleted" twice) announce again.
  ui.set({ announcement: '' });
  requestAnimationFrame(() => ui.set({ announcement: text }));
  clear = setTimeout(() => ui.set({ announcement: '' }), 4000);
}
