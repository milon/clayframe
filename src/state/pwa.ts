import { registerSW } from 'virtual:pwa-register';
import { createStore } from './store';

export interface PwaState {
  offlineReady: boolean;
  needRefresh: boolean;
  online: boolean;
  /** Chromium install prompt is available. */
  canInstall: boolean;
  /** Running as an installed PWA. */
  standalone: boolean;
}

export const pwa = createStore<PwaState>({
  offlineReady: false,
  needRefresh: false,
  online: navigator.onLine,
  canInstall: false,
  standalone: isStandalone(),
});

let update: ((reload?: boolean) => Promise<void>) | null = null;
let installEvent: BeforeInstallPromptEvent | null = null;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches
    || ('standalone' in navigator && !!(navigator as Navigator & { standalone?: boolean }).standalone);
}

export function startPwa(): void {
  update = registerSW({
    immediate: true,
    onOfflineReady: () => pwa.set({ offlineReady: true }),
    onNeedRefresh: () => pwa.set({ needRefresh: true }),
  });
  window.addEventListener('online', () => pwa.set({ online: true }));
  window.addEventListener('offline', () => pwa.set({ online: false }));
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installEvent = e as BeforeInstallPromptEvent;
    pwa.set({ canInstall: true });
  });
  window.addEventListener('appinstalled', () => {
    installEvent = null;
    pwa.set({ canInstall: false, standalone: true });
  });
}

export async function promptInstall(): Promise<boolean> {
  if (!installEvent) return false;
  await installEvent.prompt();
  const { outcome } = await installEvent.userChoice;
  installEvent = null;
  pwa.set({ canInstall: false });
  return outcome === 'accepted';
}

export function applyUpdate(): void {
  void update?.(true);
}

export function dismissPwaNotice(): void {
  pwa.set({ offlineReady: false, needRefresh: false });
}

/** True when we should show iOS Add to Home Screen instructions. */
export function needsIosInstallHint(): boolean {
  if (pwa.get().standalone) return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}
