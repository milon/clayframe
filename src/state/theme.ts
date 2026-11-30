import { createStore } from './store';

/** `system` follows the operating system. Light is Catppuccin Latte, dark is Frappé. */
export type ThemeChoice = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export interface ThemeState {
  choice: ThemeChoice;
  resolved: ResolvedTheme;
}

const KEY = 'clayframe.theme';

/** Frappé base, Latte base. Also written to the theme-color meta tag. */
export const THEME_COLOR: Record<ResolvedTheme, string> = {
  dark: '#303446',
  light: '#eff1f5',
};

export function resolveTheme(choice: ThemeChoice, systemDark: boolean): ResolvedTheme {
  if (choice === 'light' || choice === 'dark') return choice;
  return systemDark ? 'dark' : 'light';
}

function loadChoice(): ThemeChoice {
  if (typeof localStorage === 'undefined') return 'system';
  const v = localStorage.getItem(KEY);
  return v === 'light' || v === 'dark' || v === 'system' ? v : 'system';
}

function systemDark(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
}

export function applyTheme(resolved: ResolvedTheme): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = resolved;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[resolved]);
  // Follow the app theme, not only the OS, so a forced light/dark choice keeps the tab icon in sync.
  const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"]');
  if (icon) icon.href = resolved === 'light' ? '/favicon-light.svg' : '/favicon-dark.svg';
}

export const theme = createStore<ThemeState>({
  choice: loadChoice(),
  resolved: resolveTheme(loadChoice(), systemDark()),
});

function commit(choice: ThemeChoice): void {
  const resolved = resolveTheme(choice, systemDark());
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    // Private mode can refuse storage; the choice still applies for this tab.
  }
  applyTheme(resolved);
  theme.set({ choice, resolved });
}

export function setTheme(choice: ThemeChoice): void {
  commit(choice);
}

/** Pin the opposite of whatever is on screen, leaving "system" behind. */
export function toggleTheme(): void {
  commit(theme.get().resolved === 'dark' ? 'light' : 'dark');
}

applyTheme(theme.get().resolved);

if (typeof matchMedia === 'function') {
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (theme.get().choice === 'system') commit('system');
  });
}
