import { createStore } from './store';

export const ui = createStore({ help: false, settings: false });

export function toggleHelp(open = !ui.get().help): void {
  ui.set({ help: open });
}

export function toggleSettings(open = !ui.get().settings): void {
  ui.set({ settings: open });
}
