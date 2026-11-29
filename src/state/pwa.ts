import { registerSW } from 'virtual:pwa-register';
import { createStore } from './store';

export interface PwaState {
  offlineReady: boolean;
  needRefresh: boolean;
  online: boolean;
}

export const pwa = createStore<PwaState>({
  offlineReady: false,
  needRefresh: false,
  online: navigator.onLine,
});

let update: ((reload?: boolean) => Promise<void>) | null = null;

export function startPwa(): void {
  update = registerSW({
    immediate: true,
    onOfflineReady: () => pwa.set({ offlineReady: true }),
    onNeedRefresh: () => pwa.set({ needRefresh: true }),
  });
  window.addEventListener('online', () => pwa.set({ online: true }));
  window.addEventListener('offline', () => pwa.set({ online: false }));
}

export function applyUpdate(): void {
  void update?.(true);
}

export function dismissPwaNotice(): void {
  pwa.set({ offlineReady: false, needRefresh: false });
}
