import { useEffect } from 'preact/hooks';

export interface Shortcut {
  key: string;
  /** `mod` is Cmd on macOS and Ctrl elsewhere. */
  mods?: ('mod' | 'shift' | 'alt')[];
  label: string;
  /** Heading in the shortcut help; shortcuts without one are hidden there. */
  group?: string;
  run: (e: KeyboardEvent) => void;
}

export interface HelpRow {
  label: string;
  keys: string[];
}

/** Shortcuts grouped for display, with keys that share a label merged into one row. */
export function helpGroups(shortcuts: Shortcut[]): { group: string; rows: HelpRow[] }[] {
  const groups = new Map<string, Map<string, string[]>>();
  for (const s of shortcuts) {
    if (!s.group) continue;
    const rows = groups.get(s.group) ?? new Map<string, string[]>();
    groups.set(s.group, rows);
    rows.set(s.label, [...(rows.get(s.label) ?? []), formatKey(s)]);
  }
  return [...groups].map(([group, rows]) => ({
    group,
    rows: [...rows].map(([label, keys]) => ({ label, keys })),
  }));
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

const ARROWS: Record<string, string> = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' };

export function formatKey(s: Pick<Shortcut, 'key' | 'mods'>): string {
  const mods = (s.mods ?? []).map((m) => (m === 'mod' ? (isMac ? '⌘' : 'Ctrl') : m === 'shift' ? '⇧' : isMac ? '⌥' : 'Alt'));
  const key = s.key === ' ' ? 'Space' : s.key.length === 1 ? s.key.toUpperCase() : (ARROWS[s.key] ?? s.key);
  return [...mods, key].join(isMac ? '' : '+');
}

function matches(e: KeyboardEvent, s: Shortcut): boolean {
  const mods = s.mods ?? [];
  const mod = isMac ? e.metaKey : e.ctrlKey;
  if (mods.includes('mod') !== mod) return false;
  if (mods.includes('alt') !== e.altKey) return false;
  // Shift is part of the character for keys like "+" and "?", so only enforce it when declared.
  if (mods.includes('shift') && !e.shiftKey) return false;
  if (!mods.includes('shift') && e.shiftKey && /^[a-z]$/i.test(s.key)) return false;
  return e.key.toLowerCase() === s.key.toLowerCase();
}

function typingInField(e: KeyboardEvent): boolean {
  const el = e.target as HTMLElement | null;
  if (!el) return false;
  if (el.isContentEditable) return true;
  if (el instanceof HTMLInputElement) {
    return !['checkbox', 'radio', 'range', 'button'].includes(el.type);
  }
  return el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;
}

export function useShortcuts(shortcuts: Shortcut[], enabled = true): void {
  useEffect(() => {
    if (!enabled) return;
    let swallowKeyup: string | null = null;
    const onKey = (e: KeyboardEvent) => {
      if (typingInField(e)) return;
      const hit = shortcuts.find((s) => matches(e, s));
      if (!hit) return;
      e.preventDefault();
      // A focused button activates on Space/Enter keyup, which would run a second action.
      if (e.key === ' ' || e.key === 'Enter') swallowKeyup = e.key;
      if (e.repeat && e.key === ' ') return;
      hit.run(e);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key !== swallowKeyup) return;
      swallowKeyup = null;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [shortcuts, enabled]);
}
